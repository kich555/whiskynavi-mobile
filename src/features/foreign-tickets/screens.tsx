import { refundPolicies } from "./refund";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getApiV2ForeignTicketProducts,
  getApiV2ForeignTicketProductsId,
  postApiV2TicketProductOrdersTossTickets,
} from "@/apis/generated/api";
import {
  Action,
  Field,
  FilterChip,
  Label,
  Loading,
  NavLink,
  Photo,
  Screen,
  Toggle,
  useTask,
  styles,
} from "@/components/native/ui";
import { isAdultTicketBirthDate } from "@/lib/ticket-adult-verification";
import {
  ticketLocale,
  ticketMessages,
  ticketHref,
  usd,
  type TicketLocale,
} from "./i18n";
import { foreignPayment, validatePaypalTicket } from "./payment";
function Language({
  locale,
  onChange,
}: {
  locale: TicketLocale;
  onChange: (locale: TicketLocale) => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <FilterChip
        label="English"
        selected={locale === "en"}
        onPress={() => onChange("en")}
      />
      <FilterChip
        label="日本語"
        selected={locale === "ja"}
        onPress={() => onChange("ja")}
      />
    </View>
  );
}
export function ForeignCatalog() {
  const { lang } = useLocalSearchParams<{ lang?: string }>(),
    locale = ticketLocale(lang),
    t = ticketMessages[locale];
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["foreign-products", locale, page],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (await getApiV2ForeignTicketProducts({ locale, page, size: 20 })).data,
  });
  return (
    <Screen title={t.title}>
      <Language
        locale={locale}
        onChange={(next) => {
          setPage(0);
          router.setParams({ lang: next });
        }}
      />
      <Label>{t.intro}</Label>
      {query.isLoading ? <Loading /> : null}
      {query.error ? (
        <Action title={t.retry} onPress={() => void query.refetch()} />
      ) : null}
      {query.data?.content?.map((sale) =>
        query.isPlaceholderData ? (
          <Text
            key={sale.id}
            style={styles.link}
            accessibilityState={{ disabled: true }}
          >
            {sale.name} · {usd(sale.salePrice, locale)}
          </Text>
        ) : (
          <NavLink key={sale.id} href={ticketHref(locale, `/${sale.id}`)}>
            {sale.name} · {usd(sale.salePrice, locale)}
          </NavLink>
        ),
      )}
      {query.data?.content?.length === 0 ? <Label>{t.empty}</Label> : null}
      <Action
        title={t.previous}
        disabled={query.isPlaceholderData || page === 0}
        onPress={() => setPage(page - 1)}
      />
      <Action
        title={t.next}
        disabled={
          query.isPlaceholderData ||
          !query.data ||
          page + 1 >= (query.data.page?.totalPages ?? 0)
        }
        onPress={() => setPage(page + 1)}
      />
    </Screen>
  );
}
export function ForeignProduct() {
  const params = useLocalSearchParams<{ saleId: string; lang?: string }>();
  const locale = ticketLocale(params.lang);
  return (
    <Product
      key={`${params.saleId}:${locale}`}
      id={Number(params.saleId)}
      locale={locale}
    />
  );
}
function Product({ id, locale }: { id: number; locale: TicketLocale }) {
  const t = ticketMessages[locale],
    task = useTask();
  const query = useQuery({
    queryKey: ["foreign-product", id, locale],
    queryFn: async () =>
      (await getApiV2ForeignTicketProductsId(id, { locale })).data,
    enabled: Number.isSafeInteger(id) && id > 0,
  });
  const [name, setName] = useState(""),
    [birthDate, setBirthDate] = useState(""),
    [adultUntil, setAdultUntil] = useState(0),
    [email, setEmail] = useState(""),
    [phone, setPhone] = useState(""),
    [country, setCountry] = useState(locale === "ja" ? "JP" : ""),
    [consent, setConsent] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const attempt = useRef({ fingerprint: "", key: "" });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const sale = query.data;
  if (!sale)
    return (
      <Screen title={t.title}>
        {query.isLoading ? <Loading /> : <Label>{t.unavailable}</Label>}
        <NavLink href={ticketHref(locale)}>{t.back}</NavLink>
      </Screen>
    );
  if (sale.adultVerificationRequired && adultUntil <= now)
    return (
      <Screen title={t.adultTitle}>
        <Label>{t.adultNotice}</Label>
        <Field
          label={t.idName}
          value={name}
          onChangeText={setName}
          maxLength={100}
        />
        <Field
          label={`${t.birthDate} (YYYY-MM-DD)`}
          value={birthDate}
          onChangeText={setBirthDate}
          maxLength={10}
        />
        <Action
          title={t.adultContinue}
          disabled={!name.trim() || !isAdultTicketBirthDate(birthDate)}
          onPress={() => setAdultUntil(Date.now() + 3600000)}
        />
        <NavLink href={ticketHref(locale)}>{t.back}</NavLink>
      </Screen>
    );
  const choices = [
    ...(!sale.options?.required
      ? [
          {
            id: undefined,
            label: sale.name,
            availableQuantity: sale.availableQuantity,
            additionalPrice: 0,
          },
        ]
      : []),
    ...(sale.options?.values ?? []),
  ];
  const items = choices
    .map((o) => ({
      optionId: o.id,
      quantity: Number(quantities[String(o.id)] ?? 0),
    }))
    .filter((i) => i.quantity !== 0);
  const total = items.reduce((sum, i) => sum + i.quantity, 0);
  const valid =
    sale.saleStatus === "OPEN" &&
    (!sale.saleStartAt || Date.parse(sale.saleStartAt) <= now) &&
    (!sale.saleEndAt || Date.parse(sale.saleEndAt) > now) &&
    total > 0 &&
    total <=
      Math.min(
        sale.availableQuantity ?? 0,
        sale.maxOrderQuantity ?? Infinity,
      ) &&
    items.every(
      (i) =>
        Number.isSafeInteger(i.quantity) &&
        i.quantity > 0 &&
        i.quantity <=
          (choices.find((o) => o.id === i.optionId)?.availableQuantity ?? 0),
    );
  return (
    <Screen title={sale.name}>
      <NavLink href={ticketHref(locale)}>{t.back}</NavLink>
      <Photo uri={sale.imageUrl} label={sale.name ?? t.title} />
      <Label>{sale.description}</Label>
      <Label>{usd(sale.salePrice, locale)}</Label>
      <Label>
        {t.remaining}: {sale.availableQuantity ?? 0} · {t.limit}:{" "}
        {sale.maxOrderQuantity ?? sale.availableQuantity ?? 0}
      </Label>
      <Label>
        {t.total}:{" "}
        {usd(
          items.reduce(
            (sum, item) =>
              sum +
              Math.round(
                ((sale.salePrice ?? 0) +
                  (choices.find((choice) => choice.id === item.optionId)
                    ?.additionalPrice ?? 0)) *
                  100,
              ) *
                item.quantity,
            0,
          ) / 100,
          locale,
        )}
      </Label>
      {choices.map((o) => (
        <Field
          key={String(o.id)}
          label={`${o.label} · ${usd((sale.salePrice ?? 0) + (o.additionalPrice ?? 0), locale)} · ${t.quantity}`}
          keyboardType="number-pad"
          value={quantities[String(o.id)] ?? "0"}
          onChangeText={(v) =>
            setQuantities({ ...quantities, [String(o.id)]: v })
          }
        />
      ))}
      <Label>
        {t.validity}: {sale.ticketValidFrom ?? t.immediate} —{" "}
        {sale.ticketValidUntil ?? "—"}
      </Label>
      {[t.delivery, t.personal, t.idPolicy, t.usePolicy, t.refundPolicy].map(
        (text) => (
          <Label key={text}>{text}</Label>
        ),
      )}
      <Label>{refundPolicies[locale].title}</Label>
      {refundPolicies[locale].paragraphs.map((text) => (
        <Label key={text}>{text}</Label>
      ))}
      <NavLink href="/terms">{t.terms}</NavLink>
      <Field
        label={t.name}
        value={name}
        onChangeText={setName}
        editable={!sale.adultVerificationRequired}
        maxLength={100}
      />
      <Field
        label={t.email}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        maxLength={100}
      />
      <Field
        label={t.phone}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={20}
      />
      <Field
        label={t.country}
        value={country}
        onChangeText={setCountry}
        maxLength={2}
      />
      <Toggle label={t.consent} value={consent} onChange={setConsent} />
      {task.error ? <Label>{t.error}</Label> : null}
      <Action
        title={task.pending ? t.preparing : t.payment}
        disabled={!valid || !consent || task.pending}
        onPress={() =>
          void task.run(async () => {
            if (
              !name.trim() ||
              !/^\S+@\S+\.\S+$/.test(email.trim()) ||
              !/^\+?[0-9 ()-]{7,20}$/.test(phone) ||
              !/^[A-Za-z]{2}$/.test(country)
            )
              throw new Error(t.invalid);
            if (
              sale.adultVerificationRequired &&
              (adultUntil <= Date.now() || !isAdultTicketBirthDate(birthDate))
            ) {
              setAdultUntil(0);
              throw new Error(t.adultError);
            }
            const input = {
              ticketProductId: id,
              locale,
              items,
              customerName: name.trim(),
              customerPhone: phone.trim(),
              email: email.trim(),
              ...(sale.adultVerificationRequired ? { birthDate } : {}),
            };
            const fingerprint = JSON.stringify({ ...input, country });
            if (attempt.current.fingerprint !== fingerprint)
              attempt.current = { fingerprint, key: randomUUID() };
            const { data } = await postApiV2TicketProductOrdersTossTickets(
              input,
              { headers: { "Idempotency-Key": attempt.current.key } },
            );
            const ticket = validatePaypalTicket(data.ticket!);
            foreignPayment.set({
              ticket,
              locale,
              name: input.customerName,
              email: input.email,
              country: country.toUpperCase(),
            });
            router.push("/foreign/ticket-product/payment" as never);
          })
        }
      />
    </Screen>
  );
}
