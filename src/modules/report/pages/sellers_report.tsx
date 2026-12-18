import { useMemo, useState } from "react";
import { Button, Empty, Input, Spin, Table, Tag } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import {
  useReportDraws,
  useSelectedDrawId,
  useSellersReport,
} from "../hooks/useReportQueries";
import DrawSelector from "../components/DrawSelector";
import ReportShell, { StatCards } from "../components/ReportShell";
import {
  exportReportToExcel,
  formatDrawDate,
  formatMoney,
  ticketNumberOf,
  ticketPayoutOf,
  ticketPrizesLabel,
} from "../utils/report";

function SellersReport() {
  const navigate = useNavigate();
  const { data: draws } = useReportDraws();
  const { drawId, selectedDraw } = useSelectedDrawId(draws);
  const { rows, totals, isLoading } = useSellersReport(drawId);
  const [search, setSearch] = useState("");
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);

  const visibleRows = useMemo(() => {
    const sorted = [...rows].sort((a, b) => b.payout - a.payout);
    const q = search.trim().toLowerCase();
    return q
      ? sorted.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.phone.toLowerCase().includes(q)
        )
      : sorted;
  }, [rows, search]);

  const drawLabel = formatDrawDate(selectedDraw?.date);

  const handleExport = () => {
    exportReportToExcel(`Sellers_Report_${drawLabel}.xlsx`, [
      {
        name: "Sellers",
        headers: [
          "စဉ်",
          "ရောင်းချသူ (Seller)",
          "ဖုန်း",
          "ထီလက်မှတ်စုစုပေါင်း",
          "ပေါက်သည် (Won)",
          "မပေါက်ပါ (Lost)",
          "စောင့်ဆိုင်း (Pending)",
          "ပေါက်နှုန်း (%)",
          "ပေးချေငွေ (TBH)",
        ],
        rows: visibleRows.map((r, i) => [
          i + 1,
          r.name,
          r.phone,
          r.total,
          r.won,
          r.lost,
          r.pending,
          Number(r.winRate.toFixed(2)),
          r.payout,
        ]),
        widths: [8, 28, 18, 16, 14, 14, 14, 12, 18],
      },
      {
        name: "Winner Numbers",
        headers: ["ရောင်းချသူ", "အဆင့်", "ထီနံပါတ်", "ပေါက်သည့်ဆုများ", "ရရှိငွေ (TBH)"],
        rows: visibleRows.flatMap((r) =>
          r.winningTickets.map((t, i) => [
            r.name,
            i + 1,
            ticketNumberOf(t),
            ticketPrizesLabel(t),
            ticketPayoutOf(t),
          ])
        ),
        widths: [28, 8, 20, 60, 18],
      },
    ]);
  };

  const allExpanded =
    visibleRows.length > 0 &&
    visibleRows.every((r) => expandedRowKeys.includes(r.agentId));

  const toggleExpandAll = () =>
    setExpandedRowKeys(
      allExpanded ? [] : visibleRows.map((r) => r.agentId)
    );

  /** Expanded content per seller: their winning numbers, largest → smallest. */
  const expandedRowRender = (row: any) => {
    const winners = [...(row.winningTickets ?? [])].sort(
      (a, b) =>
        ticketPayoutOf(b) - ticketPayoutOf(a) ||
        String(ticketNumberOf(b)).localeCompare(String(ticketNumberOf(a)))
    );

    if (!winners.length) {
      return (
        <div className="py-2 text-sm text-slate-500">
          အနိုင်ရလက်မှတ် မရှိပါ (No winning tickets for this seller)
        </div>
      );
    }

    return (
      <div className="py-1">
        <div className="mb-2 text-sm font-medium text-slate-700">
          အနိုင်ရဂဏန်းများ — ငွေပမာဏ အကြီးမှ အငယ်စီ ({winners.length})
          <span className="ml-2 text-xs font-normal text-slate-400">
            largest → smallest
          </span>
        </div>
        <Table
          size="small"
          columns={[
            {
              title: "#",
              key: "#",
              render: (_: any, __: any, i: number) => i + 1,
            },
            {
              title: "ထီနံပါတ် (Winning Number)",
              key: "number",
              render: (_: any, t: any) => (
                <span className="font-mono font-semibold tracking-wider">
                  {ticketNumberOf(t)}
                </span>
              ),
            },
            {
              title: "ပေါက်သည့်ဆုများ",
              key: "prizes",
              render: (_: any, t: any) => ticketPrizesLabel(t),
            },
            {
              title: "ရရှိငွေ (TBH)",
              key: "payout",
              render: (_: any, t: any) => formatMoney(ticketPayoutOf(t)),
            },
          ]}
          dataSource={winners}
          rowKey={(t: any, i: number) =>
            String(t?.id ?? t?._id ?? `${ticketNumberOf(t)}-${i}`)
          }
          pagination={false}
        />
      </div>
    );
  };

  const columns: any[] = [
    { title: "#", key: "#", render: (_: any, __: any, i: number) => i + 1 },
    {
      title: "ရောင်းချသူ (Seller)",
      key: "name",
      render: (_: any, r: any) => (
        <div>
          <div className="font-medium text-slate-800">{r.name}</div>
          <div className="text-xs text-slate-400">{r.phone}</div>
        </div>
      ),
    },
    { title: "လက်မှတ်စုစုပေါင်း", dataIndex: "total", key: "total" },
    {
      title: "ပေါက်သည်",
      dataIndex: "won",
      key: "won",
      render: (v: number) => <Tag color="gold">{v}</Tag>,
    },
    {
      title: "မပေါက်ပါ",
      dataIndex: "lost",
      key: "lost",
      render: (v: number) => <Tag>{v}</Tag>,
    },
    {
      title: "စောင့်ဆိုင်း",
      dataIndex: "pending",
      key: "pending",
      render: (v: number) => <Tag color="processing">{v}</Tag>,
    },
    {
      title: "ပေါက်နှုန်း (%)",
      dataIndex: "winRate",
      key: "winRate",
      render: (v: number) => v.toFixed(1),
    },
    {
      title: "ပေးချေငွေ (TBH)",
      dataIndex: "payout",
      key: "payout",
      render: formatMoney,
    },
    {
      title: "",
      key: "action",
      render: (_: any, r: any) => (
        <Button type="link" onClick={() => navigate(`/agents/${r.agentId}`)}>
          ကြည့်ရန်
        </Button>
      ),
    },
  ];

  return (
    <ReportShell
      title="ရောင်းချသူများ အစီရင်ခံစာ"
      subtitle={`Sellers Report — per-seller tickets, wins and payout${selectedDraw ? ` · Draw: ${drawLabel}` : ""}`}
      onExport={handleExport}
      exportDisabled={!visibleRows.length}
    >
      <DrawSelector draws={draws} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          size="large"
          allowClear
          className="sm:w-72"
          placeholder="ရောင်းချသူ / ဖုန်းဖြင့် ရှာရန်"
          prefix={<SearchOutlined className="text-slate-400" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500 tabular-nums">
            {visibleRows.length} / {rows.length} sellers
          </span>
          <Button onClick={toggleExpandAll} disabled={!visibleRows.length}>
            {allExpanded ? "အားလုံးပိတ်ရန်" : "အားလုံးဖွင့်ရန်"}
          </Button>
        </div>
      </div>

      <StatCards
        stats={[
          { label: "ရောင်းချသူ စုစုပေါင်း", value: rows.length },
          { label: "လက်မှတ်စုစုပေါင်း", value: totals.total },
          { label: "ပေါက်သည်", value: totals.won },
          { label: "မပေါက်ပါ", value: totals.lost },
          { label: "စောင့်ဆိုင်း", value: totals.pending },
          { label: "ပေးချေငွေ", value: totals.payout, money: true },
        ]}
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Spin size="large" />
        </div>
      ) : !rows.length || !visibleRows.length ? (
        <div className="py-20 text-center">
          <Empty description={false} />
          <div className="mt-3 text-gray-500">
            {search
              ? "ရှာဖွေမှုနှင့် ကိုက်ညီသော ရောင်းချသူ မတွေ့ပါ"
              : "ဤရက်အတွက် ရောင်းချသူများ / လက်မှတ်များ မရှိပါ"}
          </div>
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={visibleRows}
          rowKey="agentId"
          pagination={false}
          scroll={{ x: "max-content" }}
          expandable={{
            expandedRowKeys,
            onExpandedRowsChange: (keys) =>
              setExpandedRowKeys(keys as string[]),
            expandedRowRender,
            rowExpandable: () => true,
          }}
        />
      )}
    </ReportShell>
  );
}

export default SellersReport;
