import { useMemo, useState } from "react";
import { Empty, Input, Segmented, Spin, Table, Tag } from "antd";
import { SearchOutlined, TrophyOutlined } from "@ant-design/icons";
import {
  RECENT_DRAWS_LIMIT,
  useAllDrawWinners,
  useReportDraws,
  useSelectedDrawId,
  useWinningNumbersReport,
  type WinnerRow,
} from "../hooks/useReportQueries";
import DrawSelector from "../components/DrawSelector";
import ReportShell, { StatCards } from "../components/ReportShell";
import {
  exportReportToExcel,
  formatDrawDate,
  formatMoney,
  sellerNameOf,
  ticketMatchesNumber,
  ticketNumberOf,
  ticketPayoutOf,
  ticketPrizesLabel,
} from "../utils/report";

type Scope = "draw" | "all";

const rankTag = (rank: number) => {
  if (rank === 1) return <Tag color="gold">🥇 1</Tag>;
  if (rank === 2) return <Tag>🥈 2</Tag>;
  if (rank === 3) return <Tag color="warning">🥉 3</Tag>;
  return <span className="text-slate-500 tabular-nums">{rank}</span>;
};

function BiggestWinner() {
  const { data: draws } = useReportDraws();
  const { drawId, selectedDraw } = useSelectedDrawId(draws);
  const [scope, setScope] = useState<Scope>("draw");
  const [search, setSearch] = useState("");

  const drawReport = useWinningNumbersReport(scope === "draw" ? drawId : "");
  const allReport = useAllDrawWinners(scope === "all" ? draws : undefined);

  const allRows: WinnerRow[] = useMemo(() => {
    if (scope === "all") return allReport.rows;
    return drawReport.winnerTickets.map((ticket: any) => ({
      ticket,
      drawId,
      drawDate: ticket?.DrawCategory?.date ?? selectedDraw?.date,
      drawNumber:
        ticket?.DrawCategory?.drawNumber ?? selectedDraw?.drawNumber,
      payout: ticketPayoutOf(ticket),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, allReport.rows, drawReport.winnerTickets, selectedDraw]);

  const sortedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...allRows]
      .sort((a, b) => b.payout - a.payout)
      .filter(
        (r) =>
          !q ||
          ticketMatchesNumber(r.ticket, search) ||
          sellerNameOf(r.ticket).toLowerCase().includes(q)
      );
  }, [allRows, search]);

  const topWinner = sortedRows[0];
  const isLoading =
    scope === "draw" ? drawReport.isLoading : allReport.isLoading;
  const totalPayout = allRows.reduce((s, r) => s + r.payout, 0);

  const handleExport = () => {
    exportReportToExcel(
      scope === "all"
        ? "Biggest_Winners_All_Draws.xlsx"
        : `Biggest_Winners_${formatDrawDate(selectedDraw?.date)}.xlsx`,
      [
        {
          name: "Biggest Winners",
          headers: [
            "အဆင့်",
            "ထီနံပါတ်",
            "ရောင်းချသူ",
            "ထီဖွင့်ရက်",
            "မဲနံပါတ်",
            "ပေါက်သည့်ဆုများ",
            "ရရှိငွေ (TBH)",
          ],
          rows: sortedRows.map((r, i) => [
            i + 1,
            ticketNumberOf(r.ticket),
            sellerNameOf(r.ticket),
            formatDrawDate(r.drawDate),
            r.drawNumber ?? "-",
            ticketPrizesLabel(r.ticket),
            r.payout,
          ]),
          widths: [8, 20, 28, 16, 12, 60, 18],
        },
      ]
    );
  };

  const columns: any[] = [
    {
      title: "အဆင့်",
      key: "rank",
      render: (_: any, __: any, i: number) => rankTag(i + 1),
    },
    {
      title: "ထီနံပါတ်",
      key: "number",
      render: (_: any, r: WinnerRow) => (
        <span className="font-mono font-semibold tracking-wider">
          {ticketNumberOf(r.ticket)}
        </span>
      ),
    },
    {
      title: "ရောင်းချသူ (အနိုင်ရသူ)",
      key: "seller",
      render: (_: any, r: WinnerRow) => sellerNameOf(r.ticket),
    },
    {
      title: "ထီဖွင့်ရက် / မဲ",
      key: "draw",
      render: (_: any, r: WinnerRow) => (
        <span>
          {formatDrawDate(r.drawDate)}
          {r.drawNumber ? <span className="text-slate-400"> · #{r.drawNumber}</span> : null}
        </span>
      ),
    },
    {
      title: "ပေါက်သည့်ဆုများ",
      key: "prizes",
      render: (_: any, r: WinnerRow) => ticketPrizesLabel(r.ticket),
    },
    {
      title: "ရရှိငွေ (TBH)",
      dataIndex: "payout",
      key: "payout",
      render: formatMoney,
    },
  ];

  return (
    <ReportShell
      title="အကြီးဆုံး အနိုင်ရသူ"
      subtitle="Biggest Winner — winning tickets ranked by prize amount (highest first)"
      onExport={handleExport}
      exportDisabled={!sortedRows.length}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          size="large"
          value={scope}
          onChange={(v) => setScope(v as Scope)}
          options={[
            { label: "ရွေးထားသောရက် (Selected draw)", value: "draw" },
            {
              label: `မဲအားလုံး — နောက်ဆုံး ${RECENT_DRAWS_LIMIT} ရက်`,
              value: "all",
            },
          ]}
        />
        <Input
          size="large"
          allowClear
          className="sm:w-72"
          placeholder="ဂဏန်း / ရောင်းချသူဖြင့် ရှာရန်"
          prefix={<SearchOutlined className="text-slate-400" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {scope === "draw" ? <DrawSelector draws={draws} /> : null}

      <StatCards
        stats={[
          { label: "အနိုင်ရလက်မှတ်", value: allRows.length },
          { label: "စုစုပေါင်း ပေးချေငွေ", value: totalPayout, money: true },
          { label: "အကြီးဆုံး ပေးချေငွေ", value: topWinner?.payout ?? 0, money: true },
          {
            label: "ပျမ်းမျှ ပေးချေငွေ",
            value: allRows.length
              ? Math.round(totalPayout / allRows.length)
              : 0,
            money: true,
          },
        ]}
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Spin size="large" />
        </div>
      ) : !sortedRows.length ? (
        <div className="py-20 text-center">
          <Empty description={false} />
          <div className="mt-3 text-gray-500">
            {search
              ? "ရှာဖွေမှုနှင့် ကိုက်ညီသော အနိုင်ရလက်မှတ် မတွေ့ပါ"
              : "အနိုင်ရလက်မှတ် မရှိသေးပါ"}
          </div>
        </div>
      ) : (
        <>
          {topWinner ? (
            <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-700 p-6 text-white shadow-sm">
              <div className="flex items-center gap-2 text-sm uppercase tracking-widest text-amber-100">
                <TrophyOutlined />
                အကြီးဆုံး အနိုင်ရသူ · {formatDrawDate(topWinner.drawDate)}
                {topWinner.drawNumber ? ` · #${topWinner.drawNumber}` : ""}
              </div>
              <div className="mt-3 font-mono text-4xl font-bold tracking-widest">
                {ticketNumberOf(topWinner.ticket)}
              </div>
              <div className="mt-2 text-lg">
                {ticketPrizesLabel(topWinner.ticket)}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-amber-50">
                <span>ရောင်းချသူ: {sellerNameOf(topWinner.ticket)}</span>
                <span className="text-xl font-bold tabular-nums">
                  {formatMoney(topWinner.payout)}
                </span>
              </div>
            </div>
          ) : null}

          <Table
            columns={columns}
            dataSource={sortedRows}
            rowKey={(r: WinnerRow, i: number) =>
              String(
                r.ticket?.id ??
                  r.ticket?._id ??
                  `${ticketNumberOf(r.ticket)}-${r.drawId}-${i}`
              )
            }
            pagination={false}
            scroll={{ x: "max-content" }}
          />
        </>
      )}
    </ReportShell>
  );
}

export default BiggestWinner;
