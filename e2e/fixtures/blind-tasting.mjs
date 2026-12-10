// Read-only fixtures used by the route inventory; mutation tests own page routes.
const notice = {
  id: 1,
  title: "감각으로 찾는 한 잔",
  status: "PUBLISHED",
  applyOpenAt: "2020-01-01T00:00:00Z",
  applyCloseAt: "2099-01-01T00:00:00Z",
  resultsPublic: false,
};
export const blindTastingReads = {
  "/notices": [notice],
  "/notices/1": notice,
  "/me/applications": [
    { id: 7, noticeId: 1, status: "PARTICIPATING", version: 0 },
  ],
  "/me/restrictions": [],
  "/me/applications/7/allocations": [
    { id: 9, blindCode: "WN-021", writingGate: "OPEN" },
  ],
  "/me/applications/7/shipments": [],
};
