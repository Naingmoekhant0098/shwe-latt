import type { ReactNode } from "react";
import { Button, Card, Col, Row } from "antd";
import { FileExcelOutlined, PrinterOutlined } from "@ant-design/icons";
import { formatMoney } from "../utils/report";

interface ReportShellProps {
  title: string;
  subtitle: string;
  onExport?: () => void;
  exportDisabled?: boolean;
  children: ReactNode;
}

export default function ReportShell({
  title,
  subtitle,
  onExport,
  exportDisabled,
  children,
}: ReportShellProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="m-0 text-lg font-semibold text-slate-800">{title}</h2>
          <p className="m-0 mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex gap-2">
          {onExport ? (
            <Button
              type="primary"
              icon={<FileExcelOutlined />}
              onClick={onExport}
              disabled={exportDisabled}
            >
              Excel ထုတ်ရန်
            </Button>
          ) : null}
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>
      {children}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  money?: boolean;
}

export function StatCards({ stats }: { stats: StatCardProps[] }) {
  return (
    <Row gutter={[12, 12]}>
      {stats.map((s) => (
        <Col key={s.label} xs={12} sm={8} lg={4} flex="auto">
          <Card size="small" className="h-full">
            <div className="text-[11px] uppercase tracking-wide text-slate-400">
              {s.label}
            </div>
            <div className="mt-1 text-xl font-bold text-slate-800 tabular-nums">
              {s.money ? formatMoney(Number(s.value)) : s.value}
            </div>
          </Card>
        </Col>
      ))}
    </Row>
  );
}
