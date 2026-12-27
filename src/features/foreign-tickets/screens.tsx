import { refundPolicies } from "./refund";
import { useEffect, useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  FileText,
  Globe,
  ShieldCheck,
  Ticket,
} from "lucide-react-native";
import {
  getApiV2ForeignTicketProducts,
  getApiV2ForeignTicketProductsId,
  postApiV2TicketProductOrdersTossTickets,
} from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { isLargeFontScale } from "@/lib/responsive";
import {
  Action,
  Badge,
  EditorialEyebrow,
  Field,
  FilterChip,
  Heading,
  Label,
  Loading,
  NavLink,
  Photo,
  Screen,
  SurfaceCard,
  SurfaceLink,
  Toggle,
  useTask,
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
  const seg = useSlidingSegments(locale);
  return (
    <SlidingPillContainer
      activeRect={seg.activeRect}
      testID="foreign-language-sliding-thumb"
      style={foreignStyles.langRow}
    >
      <FilterChip
        compact
        label="English"
        selected={locale === "en"}
        hasSlidingThumb={seg.hasThumb}
        onLayout={seg.onSegmentLayout("en")}
        onPress={() => onChange("en")}
      />
      <FilterChip
        compact
        label="日本語"
        selected={locale === "ja"}
        hasSlidingThumb={seg.hasThumb}
        onLayout={seg.onSegmentLayout("ja")}
        onPress={() => onChange("ja")}
      />
    </SlidingPillContainer>
  );
}
export function ForeignCatalog() {
  const { fontScale } = useWindowDimensions();
  const stackPagination = isLargeFontScale(fontScale);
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
  const totalPages = query.data?.page?.totalPages ?? 0;
  return (
    <Screen title={t.title}>
      <Language
        locale={locale}
        onChange={(next) => {
          setPage(0);
          router.setParams({ lang: next });
        }}
      />

      <SurfaceCard style={foreignStyles.introBanner}>
        <View style={foreignStyles.heroEyebrowRow}>
          <View
            style={{ flexShrink: 0 }}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            <Globe size={14} color={amberCellar.colors.secondary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <EditorialEyebrow>INTERNATIONAL PASS · USD</EditorialEyebrow>
          </View>
        </View>
        <Text style={foreignStyles.introCopy}>{t.intro}</Text>
      </SurfaceCard>

      {query.isLoading ? <Loading variant="cards" columns={1} /> : null}
      {query.error ? (
        <SurfaceCard style={foreignStyles.sectionCard}>
          <Label muted>{t.error}</Label>
          <Action title={t.retry} onPress={() => void query.refetch()} />
        </SurfaceCard>
      ) : null}

      <View style={{ gap: 12 }}>
        {query.data?.content?.map((sale) => {
          const isAvailable =
            sale.saleStatus === "OPEN" && (sale.availableQuantity ?? 0) > 0;
          const cardContent = (
            <View style={foreignStyles.passCardInner}>
              <View style={foreignStyles.passRow}>
                <View style={foreignStyles.passThumb}>
                  {sale.imageUrl ? (
                    <Photo
                      uri={sale.imageUrl}
                      label={sale.name ?? t.title}
                      backgroundColor="transparent"
                    />
                  ) : (
                    <View
                      style={foreignStyles.passThumbFallback}
                      {...decorativeIconAccessibility(Platform.OS)}
                    >
                      <Ticket size={24} color={amberCellar.colors.secondary} />
                    </View>
                  )}
                </View>
                <View style={foreignStyles.passBody}>
                  <View style={foreignStyles.passBadgeGroup}>
                    <Badge
                      label={isAvailable ? t.available : t.soldOut}
                      tone={isAvailable ? "tertiary" : "neutral"}
                    />
                    {sale.adultVerificationRequired ? (
                      <Badge label="19+ ONLY" tone="secondary" />
                    ) : null}
                  </View>
                  <Text style={foreignStyles.passTitle} numberOfLines={2}>
                    {sale.name}
                  </Text>
                </View>
              </View>
              <View style={foreignStyles.passFooter}>
                <View style={foreignStyles.passPriceGroup}>
                  <Text style={foreignStyles.passPrice}>
                    {usd(sale.salePrice, locale)}
                  </Text>
                  {sale.availableQuantity != null ? (
                    <Text style={foreignStyles.passStock}>
                      · {sale.availableQuantity}
                    </Text>
                  ) : null}
                </View>
                <View style={foreignStyles.passCue}>
                  <Text style={foreignStyles.passCueText}>{t.details}</Text>
                  <ArrowUpRight
                    size={14}
                    color={amberCellar.colors.secondary}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                </View>
              </View>
            </View>
          );
          return query.isPlaceholderData ? (
            <View
              key={sale.id}
              style={[foreignStyles.passCard, { opacity: 0.55 }]}
              accessibilityState={{ disabled: true }}
            >
              {cardContent}
            </View>
          ) : (
            <SurfaceLink
              key={sale.id}
              href={ticketHref(locale, `/${sale.id}`)}
              style={foreignStyles.passCard}
            >
              {cardContent}
            </SurfaceLink>
          );
        })}
      </View>

      {query.data?.content?.length === 0 ? (
        <SurfaceCard style={foreignStyles.emptyCard}>
          <View
            style={foreignStyles.emptyRing}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            <Ticket
              size={26}
              strokeWidth={1.6}
              color={amberCellar.colors.secondary}
            />
          </View>
          <EditorialEyebrow>NO PASSES AVAILABLE</EditorialEyebrow>
          <Label muted>{t.empty}</Label>
        </SurfaceCard>
      ) : null}

      {stackPagination ? (
        <View style={foreignStyles.paginationStack}>
          {totalPages > 0 ? (
            <Text style={foreignStyles.pageIndicator}>
              {page + 1} / {totalPages}
            </Text>
          ) : null}
          <Action
            secondary
            size="compact"
            title={t.previous}
            disabled={query.isPlaceholderData || page === 0}
            onPress={() => setPage(page - 1)}
          />
          <Action
            secondary
            size="compact"
            title={t.next}
            disabled={
              query.isPlaceholderData || !query.data || page + 1 >= totalPages
            }
            onPress={() => setPage(page + 1)}
          />
        </View>
      ) : (
        <View style={foreignStyles.paginationRow}>
          <Action
            secondary
            size="compact"
            singleLine
            style={{ flex: 1 }}
            title={t.previous}
            disabled={query.isPlaceholderData || page === 0}
            onPress={() => setPage(page - 1)}
          />
          {totalPages > 0 ? (
            <Text style={foreignStyles.pageIndicator}>
              {page + 1} / {totalPages}
            </Text>
          ) : null}
          <Action
            secondary
            size="compact"
            singleLine
            style={{ flex: 1 }}
            title={t.next}
            disabled={
              query.isPlaceholderData || !query.data || page + 1 >= totalPages
            }
            onPress={() => setPage(page + 1)}
          />
        </View>
      )}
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
        {query.isLoading ? (
          <Loading variant="detail" />
        ) : (
          <SurfaceCard style={foreignStyles.sectionCard}>
            <Label muted>{t.unavailable}</Label>
          </SurfaceCard>
        )}
        <NavLink href={ticketHref(locale)}>{t.back}</NavLink>
      </Screen>
    );
  if (sale.adultVerificationRequired && adultUntil <= now)
    return (
      <Screen title={t.adultTitle}>
        <SurfaceCard style={foreignStyles.gateCard}>
          <View style={foreignStyles.gateHero}>
            <View
              style={foreignStyles.shieldRing}
              {...decorativeIconAccessibility(Platform.OS)}
            >
              <ShieldCheck
                size={28}
                strokeWidth={1.8}
                color={amberCellar.colors.primaryContainer}
              />
            </View>
            <EditorialEyebrow>AGE VERIFICATION</EditorialEyebrow>
            <Badge label="19+ REQUIRED" tone="secondary" />
          </View>
          <View style={foreignStyles.noticeInset}>
            <Text style={foreignStyles.noticeText}>{t.adultNotice}</Text>
          </View>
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
            leading={
              <ShieldCheck
                size={18}
                color={amberCellar.colors.onPrimaryContainer}
              />
            }
            disabled={!name.trim() || !isAdultTicketBirthDate(birthDate)}
            onPress={() => setAdultUntil(Date.now() + 3600000)}
          />
        </SurfaceCard>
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
  const computedAmount =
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
    ) / 100;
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
  const isAvailable =
    sale.saleStatus === "OPEN" && (sale.availableQuantity ?? 0) > 0;
  return (
    <Screen title={sale.name}>
      <View style={foreignStyles.heroStage}>
        <Photo
          uri={sale.imageUrl}
          label={sale.name ?? t.title}
          backgroundColor="transparent"
        />
      </View>

      <SurfaceCard style={foreignStyles.sectionCard}>
        <View style={foreignStyles.passTopRow}>
          <EditorialEyebrow>WHISKYNAVI PASS · USD</EditorialEyebrow>
          <Badge
            label={isAvailable ? t.available : t.soldOut}
            tone={isAvailable ? "tertiary" : "neutral"}
          />
        </View>
        <Text style={foreignStyles.detailPrice}>
          {usd(sale.salePrice, locale)}
        </Text>
        {sale.description ? (
          <Text style={foreignStyles.descriptionText}>{sale.description}</Text>
        ) : null}
        <View style={foreignStyles.metaInset}>
          <View style={foreignStyles.metaRow}>
            <Text style={foreignStyles.metaLabel}>{t.remaining}</Text>
            <Text style={foreignStyles.metaValue}>
              {sale.availableQuantity ?? 0}
            </Text>
          </View>
          <View style={foreignStyles.metaRow}>
            <Text style={[foreignStyles.metaLabel, { flex: 1, minWidth: 0 }]}>
              {t.limit}
            </Text>
            <Text style={foreignStyles.metaValue}>
              {sale.maxOrderQuantity ?? sale.availableQuantity ?? 0}
            </Text>
          </View>
          <View style={foreignStyles.validityRow}>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <CalendarDays size={15} color={amberCellar.colors.secondary} />
            </View>
            <Text style={foreignStyles.validityText}>
              {t.validity}: {sale.ticketValidFrom ?? t.immediate} —{" "}
              {sale.ticketValidUntil ?? "—"}
            </Text>
          </View>
        </View>
      </SurfaceCard>

      <SurfaceCard style={foreignStyles.sectionCard}>
        <View style={{ gap: 4 }}>
          <EditorialEyebrow>TICKET SELECTION</EditorialEyebrow>
          <Heading>{t.quantity}</Heading>
        </View>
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
        <View style={foreignStyles.totalBanner}>
          <Text style={foreignStyles.totalLabel}>{t.total}</Text>
          <Text style={foreignStyles.totalValue}>
            {usd(computedAmount, locale)}
          </Text>
        </View>
      </SurfaceCard>

      <SurfaceCard style={foreignStyles.sectionCard}>
        <View style={{ gap: 6 }}>
          <EditorialEyebrow>TICKET POLICY</EditorialEyebrow>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{ flexShrink: 0 }}
              {...decorativeIconAccessibility(Platform.OS)}
            >
              <FileText size={18} color={amberCellar.colors.secondary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Heading>{t.policy}</Heading>
            </View>
          </View>
        </View>
        <View style={{ gap: 10 }}>
          {[
            t.delivery,
            t.personal,
            t.idPolicy,
            t.usePolicy,
            t.refundPolicy,
          ].map((text) => (
            <View key={text} style={foreignStyles.policyRow}>
              <View style={foreignStyles.bullet} />
              <Text selectable style={foreignStyles.policyText}>
                {text}
              </Text>
            </View>
          ))}
        </View>
        <View style={foreignStyles.refundBox}>
          <Text style={foreignStyles.refundTitle}>
            {refundPolicies[locale].title}
          </Text>
          {refundPolicies[locale].paragraphs.map((text) => (
            <Text key={text} selectable style={foreignStyles.policyText}>
              {text}
            </Text>
          ))}
        </View>
        <NavLink href="/terms">{t.terms}</NavLink>
      </SurfaceCard>

      <SurfaceCard style={foreignStyles.sectionCard}>
        <View style={{ gap: 4 }}>
          <EditorialEyebrow>CHECKOUT · PAYPAL</EditorialEyebrow>
          <Heading>{t.checkout}</Heading>
        </View>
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
        {task.error ? (
          <View style={foreignStyles.errorBox}>
            <Text accessibilityRole="alert" style={foreignStyles.errorText}>
              {t.error}
            </Text>
          </View>
        ) : null}
        <Action
          title={task.pending ? t.preparing : t.payment}
          leading={
            <CreditCard
              size={18}
              color={amberCellar.colors.onPrimaryContainer}
            />
          }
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
      </SurfaceCard>
    </Screen>
  );
}

const foreignStyles = StyleSheet.create({
  introBanner: {
    padding: 16,
    gap: 8,
  },
  introCopy: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  heroEyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  passCard: {
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
    padding: 14,
  },
  passCardInner: {
    gap: 10,
  },
  passRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  passThumb: {
    flexShrink: 0,
    width: 80,
    height: 80,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  passThumbFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  passBody: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  passBadgeGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  passTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  passTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  passFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 8,
    rowGap: 4,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 10,
  },
  passPriceGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    flexShrink: 1,
    minWidth: 0,
    gap: 6,
  },
  passPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  passStock: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  passCue: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    marginLeft: "auto",
    gap: 3,
  },
  passCueText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
  },
  emptyCard: {
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: "center",
    gap: 12,
  },
  emptyRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    paddingTop: 4,
  },
  paginationStack: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 8,
    paddingTop: 4,
  },
  pageIndicator: {
    alignSelf: "center",
    flexShrink: 0,
    textAlign: "center",
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  gateCard: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 16,
    borderRadius: amberCellar.radii.xl,
    borderColor: "#d98a3c66",
  },
  gateHero: {
    alignItems: "center",
    gap: 8,
  },
  shieldRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#d98a3c55",
    alignItems: "center",
    justifyContent: "center",
  },
  noticeInset: {
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  noticeText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  heroStage: {
    aspectRatio: 1,
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
    padding: 16,
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  sectionCard: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 14,
  },
  detailPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 24,
    lineHeight: 32,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  descriptionText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurfaceVariant,
  },
  metaInset: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 14,
    gap: 10,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  metaLabel: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
  metaValue: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  validityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
  },
  validityText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  totalBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
  },
  totalLabel: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  totalValue: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  policyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: amberCellar.colors.secondary,
    marginTop: 9,
  },
  policyText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  refundBox: {
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    gap: 8,
  },
  refundTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.secondary,
  },
  errorBox: {
    padding: 12,
    borderRadius: amberCellar.radii.md,
    backgroundColor: "#ffb4ab1a",
    borderWidth: 1,
    borderColor: "#ffb4ab44",
  },
  errorText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.error,
  },
});
