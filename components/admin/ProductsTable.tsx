import Link from "next/link";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { ProductStockStatus } from "@/components/admin/ProductStockStatus";
import { ProductTableActions } from "@/components/admin/ProductTableActions";
import { StaticCopCents, StaticInteger } from "@/components/admin/ReportsAnimatedFigures";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";

export type ProductsTableRow = {
  id: string;
  name: string;
  code: string;
  categoryName: string | null;
  publicPriceCents: number;
  /** Stock en la sucursal activa. */
  stock: number;
};

// En celular el enlace del nombre cubre toda la fila; los botones van por encima.
const rowLinkClass =
  "after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--admin-coral)]";
const tdClass = "py-3 pr-5 align-middle";

export function ProductsTable({
  rows,
  canEdit,
  canStock,
  returnTo,
}: {
  rows: ProductsTableRow[];
  canEdit: boolean;
  canStock: boolean;
  returnTo: string;
}) {
  const hasActions = canEdit || canStock;
  const actions = (p: ProductsTableRow) => (
    <div className="relative z-[1]">
      <ProductTableActions
        productId={p.id}
        productName={p.name}
        referenceLabel={p.code}
        stockLocal={p.stock}
        canEdit={canEdit}
        canStock={canStock}
        returnTo={returnTo}
      />
    </div>
  );
  const nameClass = `line-clamp-2 break-words text-body font-medium ${panelStrongClass}`;
  const secondLine = (p: ProductsTableRow) => (
    <span className={`mt-0.5 block text-caption ${panelMutedClass}`}>
      {[p.code, p.categoryName].filter(Boolean).join(" · ")}
    </span>
  );

  return (
    <>
      <ul role="list" className="md:hidden">
        {rows.map((p) => (
          <li
            key={p.id}
            className={`relative py-4 first:border-t-0 ${panelRowClass}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/products/${p.id}`}
                  prefetch={false}
                  className={`${nameClass} ${rowLinkClass}`}
                >
                  {p.name}
                </Link>
                {secondLine(p)}
              </div>
              <span
                className={`shrink-0 text-body font-medium tabular-nums ${panelStrongClass}`}
              >
                <StaticCopCents cents={p.publicPriceCents} />
              </span>
            </div>
            <div className="mt-1 flex min-h-11 items-center justify-between gap-3">
              <span className={`flex items-baseline gap-3 text-body ${panelStrongClass}`}>
                <span>
                  <span className="font-medium tabular-nums">
                    <StaticInteger value={p.stock} />
                  </span>{" "}
                  <span className={panelMutedClass}>und.</span>
                </span>
                <ProductStockStatus stock={p.stock} />
              </span>
              {hasActions ? <div className="-mr-3">{actions(p)}</div> : null}
            </div>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left md:table">
        <thead>
          <tr>
            <th scope="col" className={`${panelThClass} w-[42%]`}>
              Producto
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Stock
            </th>
            <th scope="col" className={panelThClass}>
              Estado
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Precio de venta
            </th>
            {hasActions ? (
              <th scope="col" className={panelThClass}>
                <span className="sr-only">Acciones</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <ClickableTableRow
              key={p.id}
              href={`/admin/products/${p.id}`}
              ariaLabel={`Ver ${p.name}`}
              className={panelRowClass}
            >
              <td className={tdClass}>
                <span className={nameClass}>{p.name}</span>
                {secondLine(p)}
              </td>
              <td
                className={`${tdClass} text-right text-heading font-medium tabular-nums ${panelStrongClass}`}
              >
                <StaticInteger value={p.stock} />
              </td>
              <td className={`${tdClass} text-body ${panelStrongClass}`}>
                <ProductStockStatus stock={p.stock} />
              </td>
              <td
                className={`${tdClass} whitespace-nowrap text-right text-body font-medium tabular-nums ${panelStrongClass}`}
              >
                <StaticCopCents cents={p.publicPriceCents} />
              </td>
              {hasActions ? <td className="py-3">{actions(p)}</td> : null}
            </ClickableTableRow>
          ))}
        </tbody>
      </table>
    </>
  );
}
