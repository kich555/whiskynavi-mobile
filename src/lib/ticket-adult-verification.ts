/** 기존 회원가입과 동일한 기준: 한국 시간으로 19세가 되는 해부터 구매 가능. */
export function isAdultTicketBirthDate(value: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    return false;
  const year = Number(
    new Intl.DateTimeFormat("en", {
      year: "numeric",
      timeZone: "Asia/Seoul",
    }).format(now),
  );
  return year - Number(value.slice(0, 4)) >= 19;
}
