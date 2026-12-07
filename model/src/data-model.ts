import { kind } from "@platforma-open/milaboratories.repertoire-mutation-heatmap.kind";
import { createPlDataTableStateV2, DataModelBuilder } from "@platforma-sdk/model";
import {
  makeDrillDownChartState,
  makeLandscapeChartState,
  mapChartStates,
  withEmptyNAValue,
  withErrorOpacityRange,
  withParentOnXAxis,
  withRegionColoursReseeded,
  withStickyLayout,
  withYAnnotationTitleAtBottom,
} from "./chart-state";
import type {
  BlockData,
  BlockDataV1,
  BlockDataV2,
  BlockDataV3,
  BlockDataV4,
  BlockDataV5,
  BlockDataV6,
  BlockDataV7,
} from "./types";

export const dataModel = new DataModelBuilder({ kind })
  .from<BlockDataV1>("v1")
  // Nothing to carry over: the v1 state described a chart that no longer exists.
  .migrate<BlockDataV2>("v2", (v1) => ({ ...v1, singleMutantHeatmapStates: {} }))
  .migrate<BlockDataV3>("v3", (v2) => ({
    ...v2,
    singleMutantHeatmapState: withEmptyNAValue(v2.singleMutantHeatmapState),
    singleMutantHeatmapStates: Object.fromEntries(
      Object.entries(v2.singleMutantHeatmapStates).map(([key, state]) => [
        key,
        withEmptyNAValue(state),
      ]),
    ),
  }))
  .migrate<BlockDataV4>("v4", (v3) => ({ ...v3, ...mapChartStates(v3, withParentOnXAxis) }))
  // Per-position variant browsing, in one step. This feature was never released, so the several
  // versions it passed through during development are not history anyone's project has to walk —
  // v4 is the last shape that shipped.
  //
  // Adds the drill-down list and the one chart and table state they share, and drops the saved
  // region colour mapping so the palette the region column now declares can seed it. Without
  // that last part a chart keeps whatever mapping it built for itself, and a landscape and a
  // drill-down go on colouring the same region differently.
  .migrate<BlockDataV5>("v5", (v4) => ({
    ...v4,
    drillDowns: [],
    drillDownChartState: makeDrillDownChartState(),
    drillDownTableState: createPlDataTableStateV2(),
    ...mapChartStates(v4, withRegionColoursReseeded),
  }))
  // The Y-axis amino acid tracks: their titles go below the map, on every saved chart.
  .migrate<BlockDataV6>("v6", (v5) => ({
    ...v5,
    ...mapChartStates(v5, withYAnnotationTitleAtBottom),
    drillDownChartState: withYAnnotationTitleAtBottom(v5.drillDownChartState),
  }))
  // The reversed error opacity, on the landscape and drill-down charts.
  .migrate<BlockDataV7>("v7", (v6) => ({
    ...v6,
    singleMutantHeatmapState: withErrorOpacityRange(v6.singleMutantHeatmapState),
    singleMutantHeatmapStates: Object.fromEntries(
      Object.entries(v6.singleMutantHeatmapStates).map(([key, state]) => [
        key,
        withErrorOpacityRange(state),
      ]),
    ),
    drillDownChartState: withErrorOpacityRange(v6.drillDownChartState),
  }))
  // Sticky axes and legend, no title in the chart, Y track titles on top: on every saved chart.
  .migrate<BlockData>("v8", (v7) => ({
    ...v7,
    ...mapChartStates(v7, withStickyLayout),
    drillDownChartState: withStickyLayout(v7.drillDownChartState),
  }))
  // The defaults only. The model declares `applyParams`, so a block created with params gets
  // `applyParams(defaults, params)` and `init` never sees them. The first four fields are the
  // kind's init-params contract: nothing picked yet.
  .init(() => ({
    scoreRefs: [],
    drillDowns: [],
    drillDownChartState: makeDrillDownChartState(),
    drillDownTableState: createPlDataTableStateV2(),
    // The landing page opens with the Settings drawer out: a fresh block has nothing to plot,
    // and Settings is the first thing the user needs. The page closes it when a run starts.
    singleMutantHeatmapState: makeLandscapeChartState("Single Mutation Landscape", "settings"),
    singleMutantHeatmapStates: {},
  }));
