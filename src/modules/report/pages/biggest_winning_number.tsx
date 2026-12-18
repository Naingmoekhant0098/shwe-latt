import { useMemo, useState } from "react";
import { Button, Empty, Modal, Spin, Table, Tag } from "antd";
import { CrownOutlined, TrophyOutlined } from "@ant-design/icons";
import {
  RECENT_DRAWS_LIMIT,
  useBiggestPrizeHistory,
  useReportDraws,
  useSelectedDrawId,
  useWinningNumbersReport,
} from "../hooks/useReportQueries";
import DrawSelector from "../components/DrawSelector";
import ReportShell, { StatCards } from "../components/ReportShell";
import {
  biggestPrizeGroup,
  exportReportToExcel,
  formatDrawDate,
  formatMoney,
} from "../utils/report";

const HighlightedNumber = ({ value }: { value: string }) => {
  if (value.length <= 3) {
    return <span className="font-bold text-amber-600">{value}</span>;
  }
  return (
    <span className="tracking-wider">
      {value.slice(0, -3)}
      <span className="font-bold text-amber-600">{value.slice(-3)}</span>
    </span>
  );
};

function BiggestWinningNumber() {
  const { data: draws } = useReportDraws();
  const { drawId, selectedDraw } = useSelectedDrawId(draws);
  const { groups, isLoading, isError } = useWinningNumbersReport(drawId);
  const { rows: history, isLoading: historyLoading } =
    useBiggestPrizeHistory(draws);

  const sortedGroups = useMemo(
    () =>
      [...groups].sort(
        (a, b) => Number(b.amount || 0) - Number(a.amount || 0)
      ),
    [groups]
  );
  const biggest = biggestPrizeGroup(groups);
  const drawLabel = formatDrawDate(selectedDraw?.date);

  /* Winning numbers are shown in a modal when a prize row is clicked. */
  interface PrizeModalData {
    prizeName: string;
    amount: number;
    type: string;
    numbers: string[];
    drawLabel: string;
    isBiggest?: boolean;
  }
  const [modalData, setModalData] = useState<PrizeModalData | null>(null);

  const openPrizeModal = (g: any, label: string) =>
    setModalData({
      prizeName: g.prizeName,
      amount: Number(g.amount || 0),
      type: g.type,
      numbers: g.numbers ?? [],
      drawLabel: label,
      isBiggest: g === biggest,
    });

  const openHistoryModal = (h: any) =>
    setModalData({
      prizeName: h.prizeName,
      amount: Number(h.amount || 0),
      type: h.type,
      numbers: h.numbers ?? [],
      drawLabel: `${formatDrawDate(h.date)}${h.drawNumber ? ` · #${h.drawNumber}` : ""}`,
      isBiggest: true,
    });

  const handleExport = () => {
    exportReportToExcel(`Biggest_Winning_Number_${drawLabel}.xlsx`, [
      {
        name: "Prize Groups",
        headers: ["အဆင့်", "ဆုအမျိုးအစား", "ဆုကြေးငွေ (TBH)", "အမျိုးအစား", "အနိုင်ရဂဏန်းများ"],
        rows: sortedGroups.map((g, i) => [
          i + 1,
          g.prizeName,
          Number(g.amount || 0),
          g.type === "running" ? "Running" : "Prize",
          (g.numbers ?? []).join(", "),
        ]),
        widths: [8, 32, 18, 14, 80],
      },
      {
        name: "History",
        headers: ["ထီဖွင့်ရက်", "မဲနံပါတ်", "အကြီးဆုံးဆု", "ဆုကြေးငွေ (TBH)", "အနိုင်ရဂဏန်းများ"],
        rows: history.map((h) => [
          formatDrawDate(h.date),
          h.drawNumber ?? "-",
          h.prizeName,
          h.amount,
          h.numbers.join(", "),
        ]),
        widths: [18, 12, 32, 18, 80],
      },
    ]);
  };

  const groupColumns: any[] = [
    { title: "#", key: "#", render: (_: any, __: any, i: number) => i + 1 },
    {
      title: "ဆုအမျိုးအစား",
      key: "prize",
      render: (_: any, g: any) => (
        <span className="font-medium text-slate-800">
          {g.prizeName}
          {biggest && g === biggest ? (
            <Tag color="gold" className="ml-2">
              <CrownOutlined /> အကြီးဆုံး
            </Tag>
          ) : null}
        </span>
      ),
    },
    {
      title: "အမျိုးအစား",
      key: "type",
      render: (_: any, g: any) => (
        <Tag color={g.type === "running" ? "processing" : "gold"}>
          {g.type === "running" ? "Running" : "Prize"}
        </Tag>
      ),
    },
    {
      title: "ဆုကြေးငွေ (TBH)",
      dataIndex: "amount",
      key: "amount",
      render: formatMoney,
    },
    {
      title: "အနိုင်ရဂဏန်းများ",
      key: "numbers",
      render: (_: any, g: any) => (
        <span className="font-medium tabular-nums">
          {(g.numbers ?? []).length} ခု
        </span>
      ),
    },
    {
      title: "",
      key: "action",
      render: (_: any, g: any) => (
        <Button
          type="link"
          onClick={(e) => {
            e.stopPropagation();
            openPrizeModal(g, drawLabel);
          }}
        >
          ကြည့်ရန်
        </Button>
      ),
    },
  ];

  const historyColumns: any[] = [
    {
      title: "ထီဖွင့်ရက်",
      key: "date",
      render: (_: any, h: any) => formatDrawDate(h.date),
    },
    {
      title: "မဲနံပါတ်",
      dataIndex: "drawNumber",
      key: "drawNumber",
      render: (v: any) => (v ? `#${v}` : "-"),
    },
    { title: "အကြီးဆုံးဆု", dataIndex: "prizeName", key: "prizeName" },
    {
      title: "ဆုကြေးငွေ (TBH)",
      dataIndex: "amount",
      key: "amount",
      render: formatMoney,
    },
    {
      title: "အနိုင်ရဂဏန်းများ",
      key: "numbers",
      render: (_: any, h: any) => (
        <span className="font-medium tabular-nums">{h.numbers.length} ခု</span>
      ),
    },
    {
      title: "",
      key: "action",
      render: (_: any, h: any) => (
        <Button
          type="link"
          onClick={(e) => {
            e.stopPropagation();
            openHistoryModal(h);
          }}
        >
          ကြည့်ရန်
        </Button>
      ),
    },
  ];

  return (
    <ReportShell
      title="အကြီးဆုံး ပေါက်ဂဏန်း"
      subtitle={`Biggest Winning Number — highest prize of each draw${selectedDraw ? ` · Selected: ${drawLabel}` : ""}`}
      onExport={handleExport}
      exportDisabled={!sortedGroups.length && !history.length}
    >
      <DrawSelector draws={draws} />

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Spin size="large" />
        </div>
      ) : isError ? (
        <div className="py-20 text-center text-red-500">
          အစီရင်ခံစာ ရယူရန် အဆင်မပြေပါ။ ပြန်လည်ကြိုးစားပါ။
        </div>
      ) : !biggest ? (
        <div className="py-20 text-center">
          <Empty description={false} />
          <div className="mt-3 text-gray-500">
            ဤရက်အတွက် ထီပေါက်စဉ် မရှိသေးပါ
          </div>
        </div>
      ) : (
        <>
          <StatCards
            stats={[
              { label: "ဆုအမျိုးအစား", value: groups.length },
              {
                label: "အနိုင်ရဂဏန်း",
                value: groups.reduce((s, g) => s + (g.numbers?.length ?? 0), 0),
              },
              { label: "အကြီးဆုံးဆုကြေး", value: biggest.amount, money: true },
              {
                label: "အကြီးဆုံးပေါက်ဂဏန်း အရေအတွက်",
                value: biggest.numbers?.length ?? 0,
              },
            ]}
          />

          <div>
            <h3 className="m-0 mb-3 text-base font-semibold text-slate-800">
              <TrophyOutlined className="mr-2 text-primary" />
              ဆုအမျိုးအစားအားလုံး — ဆုကြေးအလိုက် အဆင့်စဉ်
              <span className="ml-2 text-xs font-normal text-slate-400">
                (အတန်းကို နှိပ်ပါ — ဂဏန်းများကို modal ဖြင့်ပြမည်)
              </span>
            </h3>
            <Table
              columns={groupColumns}
              dataSource={sortedGroups}
              rowKey={(g: any, i: number) => `${g.prizeName}-${i}`}
              pagination={false}
              scroll={{ x: "max-content" }}
              onRow={(g: any) => ({
                onClick: () => openPrizeModal(g, drawLabel),
                style: { cursor: "pointer" },
              })}
            />
          </div>
        </>
      )}

      {/* History across recent draws */}
      <div>
        <h3 className="m-0 mb-3 text-base font-semibold text-slate-800">
          မှတ်တမ်း — နောက်ဆုံး {RECENT_DRAWS_LIMIT} ရက်စီမှ အကြီးဆုံးပေါက်ဂဏန်း
        </h3>
        {historyLoading ? (
          <div className="flex items-center justify-center py-10">
            <Spin />
          </div>
        ) : !history.length ? (
          <p className="text-sm text-slate-500">မှတ်တမ်း မရှိပါ</p>
        ) : (
          <Table
            columns={historyColumns}
            dataSource={history}
            rowKey="drawId"
            pagination={false}
            scroll={{ x: "max-content" }}
            onRow={(h: any) => ({
              onClick: () => openHistoryModal(h),
              style: { cursor: "pointer" },
            })}
          />
        )}
      </div>

      {/* Winning numbers modal */}
      <Modal
        open={!!modalData}
        onCancel={() => setModalData(null)}
        footer={
          <Button type="primary" onClick={() => setModalData(null)}>
            ပိတ်ရန်
          </Button>
        }
        title={
          <span className="text-sm font-semibold">
            {modalData?.isBiggest ? (
              <CrownOutlined className="mr-2 text-amber-500" />
            ) : null}
            {modalData?.prizeName}
            {modalData?.isBiggest ? (
              <Tag color="gold" className="ml-2">
                အကြီးဆုံး
              </Tag>
            ) : null}
          </span>
        }
        centered
        width={640}
      >
        {modalData ? (
          <div className="text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>ထီဖွင့်ရက်: {modalData.drawLabel}</span>
              <span className="tabular-nums">
                ဆုကြေး: {formatMoney(modalData.amount)}
              </span>
              <Tag color={modalData.type === "running" ? "processing" : "gold"}>
                {modalData.type === "running" ? "Running" : "Prize"}
              </Tag>
            </div>

            <div className="mt-2 text-[11px] uppercase tracking-wide text-slate-400">
              အနိုင်ရဂဏန်းများ ({modalData.numbers.length})
            </div>
            {modalData.numbers.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {modalData.numbers.map((n, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-slate-50 px-2.5 py-1 font-mono text-sm font-semibold tracking-wider"
                  >
                    <HighlightedNumber value={n} />
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">ဂဏန်း မရှိပါ</p>
            )}
          </div>
        ) : null}
      </Modal>
    </ReportShell>
  );
}

export default BiggestWinningNumber;
