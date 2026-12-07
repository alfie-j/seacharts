import { BacktestView } from "@/components/BacktestView";
import { runBacktest } from "@/lib/backtest";
import pro from "../../../docs/backtest-ds-results.json";
import flash from "../../../docs/backtest-deepseek-flash-results.json";

export default function Page() {
  return <BacktestView r={runBacktest()} models={{ pro: pro as any, flash: flash as any }} />;
}
