# Review and annotation methods · ANNE-sc 0.6

This guide covers evidence scoring and study selection.

This file documents the inherited marker scoring and 0.6 literature selection. Open the atlas's Cell connections section for biological context and study diagrams.

## Research question

Which human studies help distinguish related skin cell populations in inflammatory disease, and which reported genes may reflect activation, anatomy or protein measurement? The unit of extraction is a gene associated with a named population, role and publication. This is a targeted review. Results are pending independent curation.

## Selection and citation tracking

On 13 December 2026, nine searches of [Europe PMC](https://europepmc.org/) targeted inflammatory skin studies, anatomical markers and immune atlases. Search results were limited to PubMed records, requested in descending citation order with up to 100 per search. Terms included specific titles and DOIs to find landmark work. Four further queries retrieved identifiers for the 60 prior journal articles. See [search_log.csv](../data/sources/search_log.csv) for actual terms, totals, retrieval limits and file hashes. These are candidate records. Only papers selected for extraction or context were evaluated in detail.

Selection favored human primary studies with interpretable evidence in the relevant tissue, recognized journals and substantial citation histories. No journal ranking or citation threshold determined inclusion. Twelve additions had at least 100 Europe PMC citations. Dunlap et al. (R11) was included for its direct relevance to lupus and documented dataset overlap. The 100-citation filter is descriptive. Citation counts vary by index, article age and date. They apply to the entire paper.

- [review_06.csv](../data/exports/review_06.csv) joins study decisions, PubMed IDs, DOIs, journal, citation count and evidence locations via source ID. [citation_snapshot.csv](../data/sources/citation_snapshot.csv) retains the indexed title and year as returned. Original years in F04 and F2 differ from index years. Use indexed fields for reference management. Preprints have no citation count here.
- [selection.psv](../data/sources/selection.psv) fixes the new publications by PMID. No selection depends on a changing search rank. To refresh metadata in a separate checkout with an empty `validation/search06/` directory, run `python scripts/literature.py`, then `python scripts/index_articles.py YYYY-MM-DD` with the actual date. Recheck all search results and update dated UI text if publishing a new snapshot. Offline builds use the frozen files.
- review_panels.psv contains the new source-specific extractions including assay and locator. audit.csv expands them into individual rows. The 106 added rows include 78 subtype, 6 broad identity, 21 state and 1 caution observations. Existing rows retain their original study method and may include mixed assays. Published text, captions and table descriptions informed this review. The figure log records the earlier 20 visual checks only.
- Nine previously single-paper panels gained another source. A new MARCO+ macrophage panel combines Mac1 in R01 and the corresponding gene-defined phenotype in R03. CD14+ DC3 is a separate protein panel. In panel_review.csv, compare prior_papers and current_papers. Only 45 of the 48 multi-paper panels have a recurring marker. Venule, follicular outer root sheath and lipid-associated macrophage panels have no exact recurring gene. Only 34 panels have at least two journal articles after removing known project sources. Different articles can share datasets, including L1 and L2.
- R08, R12 and R13 provide context only. R11 moved out of the prior screen after verification of the skin-specific clusters. Selected human skin protein observations use CD49a = ITGA1, CD103 = ITGAE and L-selectin = SELL. An epitope cannot be assumed to have a detectable transcript. Use the assay column and original paper.

## Primary evidence to review first

- [Reynolds et al., Science](https://pmc.ncbi.nlm.nih.gov/articles/PMC7611557/) report inflammatory vascular and stromal programs alongside macrophage subsets. VE3 and Fb2 chemokines are kept as states. [Nakamizo et al., JEM](https://pmc.ncbi.nlm.nih.gov/articles/PMC8292131/) distinguish myeloid populations using both sorting and transcripts.
- [Ohyama et al., JCI](https://www.jci.org/articles/view/26043) compare human anagen bulge to sub-bulge. KRT15 overlaps basal cells. [Philippeos et al., JID](https://pmc.ncbi.nlm.nih.gov/articles/PMC5869055/) support papillary enrichment but also show broader MFAP5 staining.
- [Liu et al., Science Immunology](https://pmc.ncbi.nlm.nih.gov/articles/PMC9301819/) distinguish naive and central memory populations with protein information. [Watanabe et al., Science Translational Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC4425193/) show that resident cells can lack CD103. [Gellatly et al., Science Translational Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC8686160/) provide epidermal layer markers in vitiligo.

## Cluster preview

Export a Seurat FindAllMarkers result with `write.csv(markers, "markers.csv", row.names = FALSE)`. After building, open `web/dist/Annotate.html` and load the CSV or paste CSV/TSV. Use current human symbols. Only cluster and gene are required. With no fold-change column the tool assumes pre-ranked positive markers. When supplied, avg_log2FC takes priority over avg_logFC. Positive values are sorted descending. p_val_adj must be at most 0.05 if present. Duplicate symbols retain their highest eligible fold change before taking 20, 25 or all. Missing and downregulated genes do not count against a label.

The preview uses journal evidence only. Explicit protein-only observations and legacy sources G01–G04, T04, N01 and P02 are omitted from scoring. Other legacy assays have not been exhaustively separated. The annotation page excludes known project sources automatically. For each matching gene, give 1 point or 1.5 when at least two papers report it under the same label. Divide by the number of eligible labels sharing that gene. Sum across distinct positive hits. Citation counts, rank position after truncation, protein staining and CellTypist weights have no effect.

At each level require at least two hits, one recurring marker and a runner-up score strictly below 75% of the leader. Rank parent identities first, then only subtypes of a resolved parent. State hits supply context. Scores favor larger panels. These choices are exploratory and uncalibrated. The rules cannot recover a one-gene population or a panel supported entirely by one source. Candidate scores in exports are rounded for display. Unresolved clusters remain visible.

For a local broad-label comparison with Node 22 and Python 3.10+, build the atlas and run `python scripts/compare_labels.py markers.csv labels.csv new_output.csv`. Supply unique cluster and manual_label columns with identical cluster IDs. The script runs all three settings with project exclusions and counts exact string matches per cluster. It refuses to overwrite an existing result. Test independently before scientific use. Neither broad-label agreement nor literature recurrence establishes subtype accuracy.
