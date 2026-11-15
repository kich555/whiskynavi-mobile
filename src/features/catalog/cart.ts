import {
  getCurrent,
  getOrCreate,
  quote,
  type CartResponse,
  type CartQuoteResponse,
} from "@/apis/generated/api";
import { ApiError } from "@/apis/mutator";
import { session } from "@/lib/session";
import { storage } from "@/lib/storage";
async function hasCartIdentity() {
  const token = await storage.get("wn.cart");
  if (session.get()?.accessToken) {
    if (!token) await getOrCreate();
    return true;
  }
  return Boolean(token);
}
function isMissingCart(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 404 ||
      (error.status === 400 &&
        error.serverMessage === "장바구니를 찾을 수 없습니다."))
  );
}
export async function readCart(): Promise<CartResponse> {
  try {
    if (!(await hasCartIdentity())) return { items: [] };
    return (await getCurrent()).data;
  } catch (error) {
    if (isMissingCart(error)) return { items: [] };
    throw error;
  }
}
export async function readCartQuote(): Promise<{ data: CartQuoteResponse }> {
  const empty = {
    data: { items: [], itemsTotalPrice: 0, shippingFee: 0, totalPrice: 0 },
  };
  try {
    if (!(await hasCartIdentity())) return empty;
    const response = await quote();
    return response.data.items?.length === 0 ? empty : response;
  } catch (error) {
    if (isMissingCart(error)) return empty;
    throw error;
  }
}
