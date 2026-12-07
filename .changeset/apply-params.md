---
"@platforma-open/milaboratories.repertoire-mutation-heatmap.model": minor
"@platforma-open/milaboratories.repertoire-mutation-heatmap.block": patch
---

Declare `applyParams`, so params can be written onto an existing block: they set the dataset, subset, parent and scores and keep the chart and table settings. Changing the dataset this way drops its old name from the subtitle and closes the open drill-downs, as picking a dataset in Settings does.
