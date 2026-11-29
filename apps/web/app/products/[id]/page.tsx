import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteFrame } from "../../../components/layout/site-frame";
import { Sprint1ProductView } from "../../../components/product/sprint1-product-view";

export const metadata: Metadata = { title: "Chi tiết món" };
export const instant = false;

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <SiteFrame>
      <Suspense fallback={<p className="container" role="status" style={{ padding: "4rem 0" }}>Đang tải món...</p>}>
        <ResolvedProduct params={params} />
      </Suspense>
    </SiteFrame>
  );
}

async function ResolvedProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Sprint1ProductView id={id} />;
}
