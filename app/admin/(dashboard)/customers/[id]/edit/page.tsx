import { CustomerForm, CustomerFormHeader } from "@/components/admin/CustomerForm";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminCustomerEditPage({
  params,
  searchParams,
}: Props) {
  await requireAdminPermission("clientes_editar");
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  const supabase = await createSupabaseServerClient();
  const { data: customer } = await supabase
    .from("customers")
    .select(
      "id,name,email,phone,document_id,document_type,requires_electronic_invoice,shipping_address,customer_kind,wholesale_discount_percent",
    )
    .eq("id", id)
    .maybeSingle();

  if (!customer) notFound();

  const { data: addressRows } = await supabase
    .from("customer_addresses")
    .select("label,address_line,reference,sort_order")
    .eq("customer_id", id)
    .order("sort_order", { ascending: true });

  const errorMessage = !error
    ? null
    : error === "name"
      ? "El nombre es obligatorio."
      : error === "duplicate_email"
        ? "Ya existe otro cliente con ese correo electrónico."
        : error === "addresses_invalid"
          ? "Los datos de dirección no son válidos. Recarga la página e intenta de nuevo."
          : error === "wholesale_required"
            ? "Para un mayorista completa el NIT, un correo válido y el teléfono."
            : "No se pudo guardar. Intenta de nuevo.";

  return (
    <div className="w-full min-w-0">
      <CustomerFormHeader
        title="Editar cliente"
        backHref={`/admin/customers/${id}`}
        backLabel={String(customer.name)}
        error={errorMessage}
      />
      <CustomerForm
        key={id}
        initial={{
          customerId: id,
          name: String(customer.name ?? ""),
          email: customer.email != null ? String(customer.email) : "",
          phone: customer.phone != null ? String(customer.phone) : "",
          documentId:
            customer.document_id != null ? String(customer.document_id) : "",
          documentType: customer.document_type === "nit" ? "nit" : "cc",
          requiresElectronicInvoice: Boolean(
            customer.requires_electronic_invoice,
          ),
          customerKind: String(customer.customer_kind ?? "retail"),
          wholesaleDiscountPercent: Number(
            customer.wholesale_discount_percent ?? 0,
          ),
          addressRows: (addressRows ?? []).map((r) => ({
            label: String(r.label ?? ""),
            address_line: r.address_line,
            reference: r.reference,
          })),
          shippingFallback:
            addressRows && addressRows.length > 0
              ? null
              : customer.shipping_address != null
                ? String(customer.shipping_address)
                : null,
        }}
      />
    </div>
  );
}
