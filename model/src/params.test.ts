import type { BlockParams } from "@platforma-open/milaboratories.repertoire-mutation-heatmap.kind";
import type { SUniversalPColumnId } from "@platforma-sdk/model";
import { createPlRef } from "@platforma-sdk/model";
import { describe, expect, test } from "vitest";
import { makeLandscapeChartState } from "./chart-state";
import { dataModel } from "./data-model";
import { applyParams, templateParams } from "./params";
import type { BlockData } from "./types";

const defaults = (): BlockData => dataModel.getDefaultData().data;

/** Params as the block receives them: they cross a JSON boundary, which drops undefined keys. */
const viaJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const matrix = createPlRef("profilerBlock0000000001", "mutationStateAa");
const otherMatrix = createPlRef("profilerBlock0000000002", "mutationStateAa");
const subset = createPlRef("filterBlock00000000001", "subsetFilter");
const kd = '{"name":"pl7.app/titeseq/kd","block":"scoresBlock0000001"}' as SUniversalPColumnId;
const expr =
  '{"name":"pl7.app/enrichment/log2","block":"scoresBlock0000002"}' as SUniversalPColumnId;

/** A block in use: everything picked, a run looked at, one drill-down open, charts edited. */
function filled(): BlockData {
  return {
    ...defaults(),
    customBlockLabel: "Round 3 map",
    defaultBlockLabel: "Library A / Round 3",
    stateMatrixRef: matrix,
    filterRef: subset,
    selectedParentId: "parent-7",
    scoreRefs: [kd, expr],
    singleMutantHeatmapStates: {
      [kd]: { ...makeLandscapeChartState("Kd", null), title: "Edited title" },
    },
    selectedLandscapeScore: kd,
    drillDowns: [{ mutationId: "A5C", scoreKey: kd, parentId: "parent-7", tab: "heatmap" }],
    activeDrillDown: "A5C",
  };
}

/** The same block with no subset picked and one score. */
function filledNoSubset(): BlockData {
  const data = filled();
  delete data.filterRef;
  return { ...data, scoreRefs: [expr] };
}

const dataCases: Record<string, () => BlockData> = {
  defaults,
  filled,
  "filled, no subset": filledNoSubset,
};

const paramsCases: Record<string, BlockParams> = {
  empty: {},
  "dataset only": { stateMatrixRef: otherMatrix },
  full: {
    stateMatrixRef: matrix,
    filterRef: subset,
    selectedParentId: "parent-2",
    scoreRefs: [expr, kd],
  },
};

describe("applyParams(d, templateParams(d)) is d", () => {
  for (const [name, data] of Object.entries(dataCases)) {
    test(name, () => {
      const d = data();
      expect(viaJson(applyParams(d, viaJson(templateParams(d))))).toStrictEqual(viaJson(d));
    });
  }
});

describe("templateParams(applyParams(d, p)) does not depend on d", () => {
  for (const [paramsName, params] of Object.entries(paramsCases)) {
    for (const [dataName, data] of Object.entries(dataCases)) {
      test(`${paramsName} onto ${dataName}`, () => {
        const p = viaJson(params);
        expect(viaJson(templateParams(applyParams(data(), p)))).toStrictEqual(
          viaJson(templateParams(applyParams(defaults(), p))),
        );
      });
    }
  }
});

describe("applyParams", () => {
  test("onto the defaults, gives what init(params) gave before", () => {
    // What the data model's `init` built from params until `applyParams` took that over.
    const oldInit = (params: BlockParams): BlockData => ({
      ...defaults(),
      stateMatrixRef: params.stateMatrixRef,
      filterRef: params.filterRef,
      selectedParentId: params.selectedParentId,
      scoreRefs: params.scoreRefs ?? [],
    });
    for (const params of Object.values(paramsCases)) {
      const p = viaJson(params);
      expect(viaJson(applyParams(defaults(), p))).toStrictEqual(viaJson(oldInit(p)));
    }
  });

  test("unsets what the params leave out", () => {
    const result = applyParams(filled(), {});
    expect(result.stateMatrixRef).toBeUndefined();
    expect(result.filterRef).toBeUndefined();
    expect(result.selectedParentId).toBeUndefined();
    expect(result.scoreRefs).toEqual([]);
  });

  test("keeps view state, the block name and drill-downs while the dataset stays", () => {
    const before = filled();
    const result = applyParams(before, viaJson(paramsCases.full));
    expect(result.selectedParentId).toBe("parent-2");
    expect(result.scoreRefs).toEqual([expr, kd]);
    expect(result.customBlockLabel).toBe(before.customBlockLabel);
    expect(result.defaultBlockLabel).toBe(before.defaultBlockLabel);
    expect(result.drillDowns).toEqual(before.drillDowns);
    expect(result.activeDrillDown).toBe(before.activeDrillDown);
    expect(result.singleMutantHeatmapStates).toEqual(before.singleMutantHeatmapStates);
    expect(result.singleMutantHeatmapState).toEqual(before.singleMutantHeatmapState);
    expect(result.drillDownChartState).toEqual(before.drillDownChartState);
    expect(result.drillDownTableState).toEqual(before.drillDownTableState);
  });

  test("drops the dataset name when the subset changes", () => {
    const result = applyParams(filled(), { ...viaJson(paramsCases.full), filterRef: undefined });
    expect(result.defaultBlockLabel).toBeUndefined();
    expect(result.drillDowns).toEqual(filled().drillDowns);
  });

  test("drops the dataset name and closes the drill-downs when the dataset changes", () => {
    const before = filled();
    const result = applyParams(before, viaJson(paramsCases["dataset only"]));
    expect(result.stateMatrixRef).toEqual(otherMatrix);
    expect(result.defaultBlockLabel).toBeUndefined();
    expect(result.drillDowns).toEqual([]);
    expect(result.customBlockLabel).toBe(before.customBlockLabel);
    expect(result.singleMutantHeatmapStates).toEqual(before.singleMutantHeatmapStates);
  });
});
