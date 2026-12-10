export const FLAVOR_GROUPS = [
  "전체",
  "과일",
  "달콤·베이커리",
  "피트·스모크",
  "플로럴·허브",
  "향신료",
  "우디·기타",
] as const;
export type FlavorGroup = (typeof FLAVOR_GROUPS)[number];

const definitions: [string, string, FlavorGroup][] = [
  ["berries", "베리류", "과일"],
  ["citrus", "시트러스류", "과일"],
  ["stone-fruit", "핵과류", "과일"],
  ["pome-fruit", "인과류", "과일"],
  ["dried-fruit", "말린 과일류", "과일"],
  ["stewed-fruit", "졸인 과일류", "과일"],
  ["honey", "꿀", "달콤·베이커리"],
  ["biscuit", "비스킷", "달콤·베이커리"],
  ["cake", "케이크", "달콤·베이커리"],
  ["butter", "버터", "달콤·베이커리"],
  ["cream", "생크림", "달콤·베이커리"],
  ["grain", "곡물", "달콤·베이커리"],
  ["bubblegum", "풍선껌", "달콤·베이커리"],
  ["peat", "피트", "피트·스모크"],
  ["smoke", "스모크", "피트·스모크"],
  ["bacon", "베이컨", "피트·스모크"],
  ["medicinal", "메디시널", "피트·스모크"],
  ["rubber", "고무", "우디·기타"],
  ["remover", "네일 리무버", "우디·기타"],
  ["varnish", "니스", "우디·기타"],
  ["coconut", "코코넛", "과일"],
  ["lavender", "라벤더", "플로럴·허브"],
  ["perfume", "퍼퓸", "플로럴·허브"],
  ["coast", "해안가", "우디·기타"],
  ["leather", "가죽", "우디·기타"],
  ["hay", "건초", "플로럴·허브"],
  ["grass", "풀내음", "플로럴·허브"],
  ["oily", "오일리", "우디·기타"],
  ["tobacco", "담배", "우디·기타"],
  ["vegetables", "야채", "플로럴·허브"],
  ["meaty", "meaty", "피트·스모크"],
  ["wine", "와인", "과일"],
  ["nuts", "견과류", "달콤·베이커리"],
  ["waxy", "waxy", "우디·기타"],
  ["chocolate", "초콜릿", "달콤·베이커리"],
  ["black-pepper", "후추", "향신료"],
  ["clove", "정향", "향신료"],
  ["cinnamon", "시나몬", "향신료"],
  ["vanilla", "바닐라", "달콤·베이커리"],
  ["caramel", "카라멜", "달콤·베이커리"],
  ["cherry", "체리", "과일"],
  ["salty", "Salty", "우디·기타"],
  ["tropical-fruit", "열대과일", "과일"],
  ["melon", "멜론", "과일"],
  ["banana", "바나나", "과일"],
  ["oak", "오크", "우디·기타"],
  ["spicy", "Spicy · 향신료", "향신료"],
];
export const FLAVORS = definitions.map(([id, label, group], index) => ({
  id,
  label,
  group,
  index,
}));
export type Flavor = (typeof FLAVORS)[number];
export type NoteKey = "overall" | "nose" | "palate" | "finish";
export const SENSES = ["nose", "palate", "finish"] as const;
export const NOTE_LABELS = {
  overall: "총평",
  nose: "노즈",
  palate: "팔레트",
  finish: "피니쉬",
};
export const NOTE_ENGLISH = {
  overall: "OVERALL",
  nose: "NOSE",
  palate: "PALATE",
  finish: "FINISH",
};
export type Note = {
  score: string;
  html: string;
  text: string;
  flavors: string[];
};
export type Draft = Record<NoteKey, Note>;
const emptyNote = (): Note => ({ score: "", html: "", text: "", flavors: [] });
export const emptyDraft = (): Draft => ({
  overall: emptyNote(),
  nose: emptyNote(),
  palate: emptyNote(),
  finish: emptyNote(),
});
export function validScore(value: string) {
  return (
    /^\d{1,3}(\.\d)?$/.test(value) && Number(value) >= 0 && Number(value) <= 100
  );
}
export const SAMPLE_CODES = ["WN-021", "WN-022", "WN-023"];
