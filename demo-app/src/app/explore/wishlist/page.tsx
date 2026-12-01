import { Suspense } from "react";
import { Wishlist } from "@/components/explore/wishlist";

export default function Page() {
  return (
    <Suspense>
      <Wishlist />
    </Suspense>
  );
}
