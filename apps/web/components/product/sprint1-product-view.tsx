"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProductDetail } from "../../types/product";
import { getProduct, ProductNotFoundError } from "../../services/product.service";
import { formatPrice } from "../../lib/format-price";
import { ProductImage } from "../menu/product-image";

export function Sprint1ProductView({ id }: { id: string }) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getProduct(id)
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ProductNotFoundError) {
          setNotFound(true);
        } else {
          setError("Không thể tải thông tin món uống. Vui lòng thử lại.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (loading) {
    return (
      <section className="section container" aria-busy="true">
        <p role="status">Đang tải thông tin món...</p>
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="section container">
        <h1>Không tìm thấy thức uống</h1>
        <p>Món uống bạn tìm hiện không tồn tại trong thực đơn.</p>
        <Link className="btn btn-coffee" href="/menu">
          Quay về thực đơn
        </Link>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="section container">
        <p role="alert">{error || "Không thể tải thông tin món uống."}</p>
        <button
          type="button"
          className="btn btn-outline-coffee"
          onClick={() => {
            setError("");
            setLoading(true);
            setAttempt((value) => value + 1);
          }}
        >
          Thử tải lại
        </button>
      </section>
    );
  }

  return (
    <section className="section container">
      <div className="bl-split" style={{ gap: "2rem", alignItems: "start" }}>
        <div>
          <ProductImage url={product.imageUrl} name={product.name} frame />
        </div>
        <div>
          {product.category && <p className="eyebrow">{product.category.name}</p>}
          <h1 className="section-title">{product.name}</h1>
          <p className="bean-price" style={{ fontSize: "1.4rem", margin: "0.75rem 0" }}>
            Giá cơ bản: {formatPrice(product.basePrice)}đ
          </p>
          {product.description && <p style={{ marginBottom: "1.25rem" }}>{product.description}</p>}

          {product.sizes.length > 0 && (
            <div style={{ marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: "1.05rem", marginBottom: "0.5rem" }}>Kích cỡ phục vụ</h2>
              <ul>
                {product.sizes.map((size) => (
                  <li key={size.id}>
                    {size.name} (+{formatPrice(size.extraPrice)}đ)
                  </li>
                ))}
              </ul>
            </div>
          )}

          {product.availableToppings.length > 0 && (
            <div style={{ marginBottom: "1.5rem" }}>
              <h2 style={{ fontSize: "1.05rem", marginBottom: "0.5rem" }}>Topping gợi ý</h2>
              <ul>
                {product.availableToppings.map((topping) => (
                  <li key={topping.id}>
                    {topping.name} (+{formatPrice(topping.price)}đ)
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Link className="btn btn-outline-coffee" href="/menu">
            Xem tiếp thực đơn
          </Link>
        </div>
      </div>
    </section>
  );
}
