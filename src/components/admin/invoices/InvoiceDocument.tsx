import { Document, Page, View, Text, Image, StyleSheet, Font } from "@react-pdf/renderer";
import type { Invoice, InvoiceLineItem } from "@/lib/invoices";
import { formatMoney, lineTotal } from "@/lib/invoices";

// Registers the site's own brand font so invoices don't default to generic Helvetica.
// Wrapped in try/catch: if the font fails to load (offline, blocked request), react-pdf
// falls back to its always-available built-in Helvetica rather than crashing or rendering blank.
let fontsRegistered = false;
function registerInvoiceFonts() {
  if (fontsRegistered) return;
  fontsRegistered = true;
  try {
    Font.register({
      family: "Inter",
      fonts: [
        { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7.ttf", fontWeight: 400 },
        { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa2JL7.ttf", fontWeight: 600 },
        { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa45L7.ttf", fontWeight: 700 },
      ],
    });
  } catch {
    fontsRegistered = false;
  }
}

const FONT_FAMILY = "Inter";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: FONT_FAMILY, fontSize: 10, color: "#1a1a2e" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 28 },
  logo: { width: 120, height: 60, objectFit: "contain", marginBottom: 8 },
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
  colDescription: { flex: 3 },
  colQty: { flex: 1, textAlign: "right" },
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
});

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

export function InvoiceDocument({ invoice }: { invoice: Partial<Invoice> & { logoUrl?: string } }) {
  registerInvoiceFonts();
  const currency = invoice.currency || "USD";
  const items: InvoiceLineItem[] = invoice.line_items ?? [];
  const status = invoice.status ?? "draft";
  const badge = STATUS_COLORS[status] ?? STATUS_COLORS["draft"]!;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            {invoice.logoUrl ? <Image style={styles.logo} src={invoice.logoUrl} /> : null}
            <Text style={styles.businessName}>{invoice.business_name || "Your Business"}</Text>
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
          <Text style={styles.sectionLabel}>Billed to</Text>
          <Text style={{ fontWeight: 600 }}>{invoice.client_name || "—"}</Text>
          {invoice.client_address ? <Text style={styles.muted}>{invoice.client_address}</Text> : null}
          {invoice.client_email ? <Text style={styles.muted}>{invoice.client_email}</Text> : null}
          {invoice.client_phone ? <Text style={styles.muted}>{invoice.client_phone}</Text> : null}
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colDescription, styles.tableHeaderText]}>Description</Text>
            <Text style={[styles.colQty, styles.tableHeaderText]}>Qty</Text>
            <Text style={[styles.colPrice, styles.tableHeaderText]}>Unit price</Text>
            <Text style={[styles.colTotal, styles.tableHeaderText]}>Total</Text>
          </View>
          {items.map((item, index) => (
            <View key={index} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDescription}>{item.description || "—"}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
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
    </Document>
  );
}
