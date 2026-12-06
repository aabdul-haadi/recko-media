import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import type { Invoice, InvoiceLineItem } from "@/lib/invoices";
import { formatMoney, lineTotal } from "@/lib/invoices";

import defaultLogo from "@/assets/invoice-logo.png?inline";
import { resolveInvoiceTerms } from "@/lib/invoice-terms";

const FONT_FAMILY = "Helvetica";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: FONT_FAMILY, fontSize: 10, color: "#1a1a2e" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 28 },
  logo: { width: 120, height: 60, objectFit: "contain", marginBottom: 8 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  avatarLetter: { color: "#ffffff", fontSize: 20, fontWeight: 700 },
  businessName: { fontSize: 14, fontWeight: 700, marginBottom: 2 },
  muted: { color: "#6b7280" },
  invoiceTitle: { fontSize: 22, fontWeight: 700, textAlign: "right", marginBottom: 6, letterSpacing: 1 },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginBottom: 2 },
  metaLabel: { color: "#6b7280", textAlign: "right" },
  metaValue: { fontWeight: 600, textAlign: "right", minWidth: 90 },
  statusBadge: { alignSelf: "flex-end", marginTop: 6, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 3, fontSize: 8, fontWeight: 700, letterSpacing: 0.5 },
  sectionLabel: { fontSize: 8, fontWeight: 700, color: "#6b7280", letterSpacing: 1, marginBottom: 4, textTransform: "uppercase" },
  billTo: { marginBottom: 24, maxWidth: 260 },
  table: { marginBottom: 16, borderTop: "1 solid #e5e7eb" },
  tableHeaderRow: { flexDirection: "row", borderBottom: "1 solid #1a1a2e", paddingVertical: 6 },
  tableRow: { flexDirection: "row", borderBottom: "1 solid #e5e7eb", paddingVertical: 6 },
  colDescription: { flex: 2.6 },
  colQty: { flex: 0.6, textAlign: "right" },
  colUnit: { flex: 0.8, textAlign: "right" },
  colPrice: { flex: 1, textAlign: "right" },
  colTotal: { flex: 1, textAlign: "right" },
  tableHeaderText: { fontSize: 8, fontWeight: 700, color: "#6b7280", letterSpacing: 0.5, textTransform: "uppercase" },
  totalsBlock: { alignSelf: "flex-end", width: 220, marginBottom: 24 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grandTotalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 8, marginTop: 4, borderTop: "1 solid #1a1a2e" },
  grandTotalLabel: { fontWeight: 700, fontSize: 12 },
  grandTotalValue: { fontWeight: 700, fontSize: 12 },
  textBlock: { marginBottom: 16, maxWidth: 420 },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, textAlign: "center", color: "#9ca3af", fontSize: 8 },
  termsBody: { fontSize: 10, lineHeight: 1.5 },
});

function initialOf(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0]!.toUpperCase() : "?";
}

function avatarColor(name: string): string {
  const palette = ["#4f46e5", "#0ea5e9", "#0d9488", "#f97316", "#84cc16", "#ec4899"];
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length]!;
}

/** Renders the signed logo image when present, otherwise a colored initial-letter avatar. */
function LogoOrAvatar({ url, name }: { url?: string | undefined; name: string }) {
  if (url) return <Image style={styles.logo} src={url} />;
  const label = name || "?";
  return (
    <View style={[styles.avatar, { backgroundColor: avatarColor(label) }]}>
      <Text style={styles.avatarLetter}>{initialOf(label)}</Text>
    </View>
  );
}

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  draft: { bg: "#e5e7eb", fg: "#374151" },
  sent: { bg: "#dbeafe", fg: "#1d4ed8" },
  paid: { bg: "#dcfce7", fg: "#15803d" },
  overdue: { bg: "#fee2e2", fg: "#b91c1c" },
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

export type InvoiceTerms = { text: string; logoUrl?: string | undefined; businessName?: string | undefined };

export function InvoiceDocument({
  invoice,
  termsAndConditions,
}: {
  invoice: Partial<Invoice> & { logoUrl?: string | undefined; clientLogoUrl?: string | undefined };
  termsAndConditions?: InvoiceTerms | undefined;
}) {
  const currency = invoice.currency || "USD";
  const items: InvoiceLineItem[] = invoice.line_items ?? [];
  const status = invoice.status ?? "draft";
  const badge = STATUS_COLORS[status] ?? STATUS_COLORS["draft"]!;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <LogoOrAvatar url={invoice.logoUrl || defaultLogo} name={invoice.business_name || "Recko Media"} />
            <Text style={styles.businessName}>{invoice.business_name || "Recko Media"}</Text>
            {invoice.business_address ? <Text style={styles.muted}>{invoice.business_address}</Text> : null}
            {invoice.business_email ? <Text style={styles.muted}>{invoice.business_email}</Text> : null}
            {invoice.business_phone ? <Text style={styles.muted}>{invoice.business_phone}</Text> : null}
          </View>
          <View>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Row label="Invoice #" value={invoice.invoice_number || "—"} />
            <Row label="Issue date" value={invoice.issue_date || "—"} />
            <Row label="Due date" value={invoice.due_date || "—"} />
            {invoice.payment_terms ? <Row label="Terms" value={invoice.payment_terms} /> : null}
            <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
              <Text style={{ color: badge.fg }}>{status.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.billTo}>
          <LogoOrAvatar url={invoice.clientLogoUrl} name={invoice.client_name || "Client"} />
          <Text style={styles.sectionLabel}>Prepared for</Text>
          <Text style={{ fontWeight: 600 }}>{invoice.client_name || "—"}</Text>
          {invoice.client_address ? <Text style={styles.muted}>{invoice.client_address}</Text> : null}
          {invoice.client_email ? <Text style={styles.muted}>{invoice.client_email}</Text> : null}
          {invoice.client_phone ? <Text style={styles.muted}>{invoice.client_phone}</Text> : null}
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colDescription, styles.tableHeaderText]}>Description</Text>
            <Text style={[styles.colQty, styles.tableHeaderText]}>Qty</Text>
            <Text style={[styles.colUnit, styles.tableHeaderText]}>Unit</Text>
            <Text style={[styles.colPrice, styles.tableHeaderText]}>Unit price</Text>
            <Text style={[styles.colTotal, styles.tableHeaderText]}>Total</Text>
          </View>
          {items.map((item, index) => (
            <View key={index} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDescription}>{item.description || "—"}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colUnit}>{item.unit || ""}</Text>
              <Text style={styles.colPrice}>{formatMoney(item.unit_price, currency)}</Text>
              <Text style={styles.colTotal}>{formatMoney(lineTotal(item), currency)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBlock}>
          <View style={styles.totalsRow}>
            <Text>Subtotal</Text>
            <Text>{formatMoney(invoice.subtotal ?? 0, currency)}</Text>
          </View>
          {(invoice.discount_amount ?? 0) > 0 && (
            <View style={styles.totalsRow}>
              <Text>
                Discount {invoice.discount_type === "percent" ? `(${invoice.discount_value}%)` : ""}
              </Text>
              <Text>-{formatMoney(invoice.discount_amount ?? 0, currency)}</Text>
            </View>
          )}
          {(invoice.tax_amount ?? 0) > 0 && (
            <View style={styles.totalsRow}>
              <Text>Tax {invoice.tax_type === "percent" ? `(${invoice.tax_value}%)` : ""}</Text>
              <Text>+{formatMoney(invoice.tax_amount ?? 0, currency)}</Text>
            </View>
          )}
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total due</Text>
            <Text style={styles.grandTotalValue}>{formatMoney(invoice.grand_total ?? 0, currency)}</Text>
          </View>
        </View>

        {invoice.payment_instructions ? (
          <View style={styles.textBlock}>
            <Text style={styles.sectionLabel}>Payment instructions</Text>
            <Text>{invoice.payment_instructions}</Text>
          </View>
        ) : null}

        {invoice.notes ? (
          <View style={styles.textBlock}>
            <Text style={styles.sectionLabel}>Notes</Text>
            <Text>{invoice.notes}</Text>
          </View>
        ) : null}

        {invoice.footer_text ? <Text style={styles.footer}>{invoice.footer_text}</Text> : null}
      </Page>

      <Page size="A4" style={styles.page}>
          <View style={styles.headerRow}>
            <View>
              <LogoOrAvatar
                url={termsAndConditions?.logoUrl || invoice.logoUrl || defaultLogo}
                name={termsAndConditions?.businessName || invoice.business_name || "Recko Media"}
              />
              <Text style={styles.businessName}>{termsAndConditions?.businessName || invoice.business_name || "Recko Media"}</Text>
            </View>
            <Text style={styles.invoiceTitle}>TERMS & CONDITIONS</Text>
          </View>
          <Text style={styles.termsBody}>{resolveInvoiceTerms(termsAndConditions?.text)}</Text>
      </Page>
    </Document>
  );
}
