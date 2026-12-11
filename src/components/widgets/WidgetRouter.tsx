import { useEffect, useRef } from "react";
import type { WidgetConfig } from "../../types";
import { mountTerminal } from "../../lib/term-engine";
import { termScenarioSetup } from "../../data/terminals/setup";
import { termScenarioDevtool } from "../../data/terminals/devtool";
import { termScenarioKas } from "../../data/terminals/kas";
import { termScenarioSwupdate } from "../../data/terminals/swupdate";
import { termScenarioChrony } from "../../data/terminals/chrony";
import MatchWidget from "./MatchWidget";
import OrderWidget from "./OrderWidget";
import SpotbugWidget from "./SpotbugWidget";
import ClassifyWidget from "./ClassifyWidget";
import PickerWidget from "./PickerWidget";
import BuilderWidget from "./BuilderWidget";

function scenarioFor(w: WidgetConfig) {
  switch (w.scenario) {
    case "devtool": return termScenarioDevtool();
    case "kas": return termScenarioKas();
    case "swupdate": return termScenarioSwupdate();
    case "chrony": return termScenarioChrony();
    default: return termScenarioSetup();
  }
}

function TerminalWidget({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) mountTerminal(ref.current, scenarioFor(w), doneKey);
  }, [w, doneKey]);
  return <div ref={ref} />;
}

export default function WidgetRouter({ w, doneKey }: { w: WidgetConfig; doneKey: string }) {
  switch (w.type) {
    case "terminal": return <TerminalWidget w={w} doneKey={doneKey} />;
    case "match": return <MatchWidget w={w} doneKey={doneKey} />;
    case "order": return <OrderWidget w={w} doneKey={doneKey} />;
    case "spotbug": return <SpotbugWidget w={w} doneKey={doneKey} />;
    case "classify": return <ClassifyWidget w={w} doneKey={doneKey} />;
    case "picker": return <PickerWidget w={w} doneKey={doneKey} />;
    case "builder": return <BuilderWidget w={w} doneKey={doneKey} />;
    default:
      return (
        <div className="box warn">
          <span className="box-t">SYSTEM</span>WIDGET NOT INSTALLED: {w.type}
        </div>
      );
  }
}