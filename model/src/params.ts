import type { BlockParams } from "@platforma-open/milaboratories.repertoire-mutation-heatmap.kind";
import type { PlRef } from "@platforma-sdk/model";
import { plRefsEqual } from "@platforma-sdk/model";
import type { BlockData } from "./types";

/**
 * The params a project exported as a template hands the block it seeds — the inverse of
 * {@link applyParams}: the dataset, its subset, the parent and the scores, so a project made
 * from the template plots what the original one did. The score ids name upstream blocks, as
 * the two references do; applying a template points all of them at the blocks of the project
 * being made.
 */
export function templateParams(data: BlockData): BlockParams {
  return {
    stateMatrixRef: data.stateMatrixRef,
    filterRef: data.filterRef,
    selectedParentId: data.selectedParentId,
    scoreRefs: data.scoreRefs,
  };
}

/**
 * Puts params onto block data — the inverse of {@link templateParams}. The four fields are the
 * params' own: one they leave out is unset (no score, for `scoreRefs`), not kept.
 *
 * The rest of the data is kept — the user's name for the block, chart and table view state —
 * except two fields that follow the dataset the way picking one in Settings does, and are kept
 * only while it stays the same:
 * - the dataset's name for the subtitle is dropped when the dataset or its subset changes, so
 *   the UI names the new one rather than going on showing the old;
 * - the open drill-downs are closed when the dataset changes: each names a substitution and a
 *   score of the previous dataset.
 */
export function applyParams(data: BlockData, params: BlockParams): BlockData {
  const sameDataset = sameRef(params.stateMatrixRef, data.stateMatrixRef);
  const sameSubset = sameDataset && sameRef(params.filterRef, data.filterRef);
  return {
    ...data,
    stateMatrixRef: params.stateMatrixRef,
    filterRef: params.filterRef,
    selectedParentId: params.selectedParentId,
    scoreRefs: params.scoreRefs ?? [],
    defaultBlockLabel: sameSubset ? data.defaultBlockLabel : undefined,
    drillDowns: sameDataset ? data.drillDowns : [],
  };
}

// Internals

function sameRef(a: PlRef | undefined, b: PlRef | undefined): boolean {
  return a === undefined || b === undefined ? a === b : plRefsEqual(a, b, true);
}
