import React from "react";

const SellersReportPage = React.lazy(() => import("../pages/sellers_report"));
const DrawSummaryReportPage = React.lazy(
  () => import("../pages/draw_summary_report")
);
const BiggestWinningNumberPage = React.lazy(
  () => import("../pages/biggest_winning_number")
);
const BiggestWinnerPage = React.lazy(() => import("../pages/biggest_winner"));

export const reportRoutes = [
  {
    path: "reports/sellers",
    element: <SellersReportPage />,
  },
  {
    path: "reports/draw-summary",
    element: <DrawSummaryReportPage />,
  },
  {
    path: "reports/biggest-winning-number",
    element: <BiggestWinningNumberPage />,
  },
  {
    path: "reports/biggest-winner",
    element: <BiggestWinnerPage />,
  },
];
