"use client";

import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  adminProductsListHref,
  clampAdminProductsPageSize,
  type AdminProductsListQuery,
} from "@/lib/admin-products-url";

type Props = {
  page: number;
  pageSize: number;
  totalCount: number;
  filters: Pick<
    AdminProductsListQuery,
    "q" | "status" | "category_id" | "categories"
  >;
};

export function AdminProductsPagination({
  page,
  pageSize,
  totalCount,
  filters,
}: Props) {
  if (totalCount <= 0) return null;

  const q = filters.q ?? "";
  const status = filters.status ?? "all";
  const category_id = filters.category_id ?? "";
  const categories = filters.categories ?? false;

  const safeSize = clampAdminProductsPageSize(pageSize);
  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const cur = Math.min(Math.max(1, page), totalPages);

  return (
    <AdminPagination
      page={cur}
      pageSize={safeSize}
      total={totalCount}
      buildHref={(next) =>
        adminProductsListHref({
          q,
          status,
          category_id,
          per_page: safeSize,
          categories,
          page: next,
        })
      }
    />
  );
}
