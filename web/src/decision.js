// Deterministic eligibility and ordering, shared by the page and scenario tests.
const fields08={
 disease:{}, tissue:{skin:'Skin',blood:'Blood / PBMC',other:'Other tissue'},
 species:{adult:'Human · adult',other:'Human · other or unknown age',mouse:'Mouse'},
 biopsy:{punch:'Punch biopsy',superficial:'Superficial / shave',excision:'Excision / deep sample',blister:'Blister / epidermis',unknown:'Unspecified'},
 condition:{lesion:'Lesional',paired:'Lesional + matched control',control:'Nonlesional / control',unknown:'Unspecified'},
 input:{top:'Top 20–25 DEGs per cluster',full:'Full positive DEG table',counts:'Raw per-cell counts',log:'Log-normalized expression',panel:'Targeted spatial · segmented cells',spots:'Spatial counts · mixed spots'},
 platform:{droplet:'Droplet scRNA-seq',plate:'Full-length scRNA-seq',nuclei:'Single-nucleus RNA-seq',unknown:'Unknown platform'},
 goal:{broad:'Broad cell types',subtype:'Within-lineage subtypes',rare:'Check a rare population',mixture:'Spot composition'},
 ref:{none:'No matching reference',match:'Matched cells + target labels',coarse:'Broad labels only',mismatch:'Different tissue or assay'},
 workflow:{r:'R / Seurat',py:'Python / Scanpy',either:'Either language'},
 panels:{no:'No custom panels',yes:'Curated marker panels'},
 tested:{no:'Tested genes unknown',yes:'Tested genes available'}
}
const initial08={disease:'lupus',tissue:'skin',species:'adult',biopsy:'punch',condition:'lesion',input:'top',platform:'droplet',goal:'broad',ref:'none',workflow:'r',panels:'no',tested:'no'}
const examples08=[
 ['Lupus · DEG list',{}],
 ['Psoriasis · Seurat',{disease:'psoriasis',ref:'match',input:'counts',condition:'paired',goal:'subtype'}],
 ['Rare immune cells',{disease:'ad',input:'log',goal:'rare',panels:'yes',ref:'match'}],
 ['Spatial spots',{disease:'ssc',input:'spots',goal:'mixture',ref:'match',biopsy:'excision'}]
]
const how08={
 anne:'Use the original RNA assay and a cluster column. For each cluster supply positive human gene symbols in rank order or include a fold-change column. Compare Top 20, Top 25 and all eligible DEGs.',
 ora:'Supply all positive DE genes, the tested background for each contrast and named positive marker sets. Run the same test for every candidate panel, then inspect contributing genes.',
 seurat:'Prepare reference and query RNA assays with compatible normalization and identifiers. Fit reference PCA, find transfer anchors and transfer the reference label vector.',
 singler:'Use labeled single-cell profiles and a query on shared genes. Check logcounts, marker coverage and the label granularity before running the classifier.',
 celltypist:'Check that the healthy adult skin model lists your target classes. Supply human symbols and AnnData with log1p expression after normalization to 10,000 counts per cell.',
 scmap:'Index a labeled reference with shared feature symbols and logcounts. Project the query cells and audit unassigned calls.',
 scanvi:'Combine raw counts on shared genes, preserve donor and technical batch fields, and mark unlabeled query cells explicitly. Reserve independent donors for evaluation.',
 sctype:'Select tissue-specific positive and exclusion signatures. Score a scaled RNA matrix and compare scores within clusters, retaining weak assignments for review.',
 sccatch:'Supply cluster IDs and appropriately normalized expression. Review pairwise markers and database support in the selected tissue.',
 clustifyr:'Average expression by cluster and by reference label. Restrict the comparison to shared informative genes and inspect competing correlations.',
 garnett:'Write a hierarchy of lineage and subtype markers in a Garnett marker file. Review selected training cells before fitting the classifier.',
 cellassign:'Start from counts, compute size factors and align a binary marker matrix to the measured genes in exactly the same order.',
 scgate:'Choose one target lineage, specify positive and exclusion markers, then audit accepted and rejected cells before subclustering.',
 actinn:'Harmonize training and query gene IDs and raw count preparation. Split training donors before feature selection and compare predictions with a simple baseline.',
 scpred:'Train on labeled reference cells, map the query into the reference feature space and tune rejection on separate validation donors.',
 scn:'Build gene-pair features using the labeled training set. Match gene identifiers across platforms and audit low-confidence or discordant calls.',
 svm:'Use normalized expression on a common gene set. Fit any preprocessing on training donors only, then classify held-out donors.',
 rctd:'Use raw counts and spatial coordinates per spot plus a labeled single-cell count reference. Choose the allowed mixture complexity to match the capture area.'
}
function evaluate08(q,data){
 const skin=q.tissue==='skin',human=q.species!=='mouse',matched=q.ref==='match'||(q.ref==='coarse'&&['broad','mixture'].includes(q.goal))
 const deg=['top','full'].includes(q.input),expression=['counts','log'].includes(q.input),spot=q.input==='spots'
 const own=q.panels==='yes',built=skin&&human
 const goal=spot?'mixture':q.goal
 const context=[]
 const note=(title,body,refs)=>context.push({title,body,refs})
 const disease=data.advisor_context.find(d=>d.id===q.disease)
 if(skin)note(disease.name,disease.advice+(human?'':' This human evidence is background only. Confirm orthologs and mouse-specific markers.'),disease.sources)
 else note(fields08.tissue[q.tissue],q.tissue==='blood'?'The atlas marker sets cover skin. Use a blood reference with the expected immune populations. Check whether subtype differences survive a donor split.':'Skin panels are disabled here. Verify the reference organ, preparation and label coverage before comparing methods.',q.tissue==='blood'?'A818 R12':'A816')
 if(skin){
  const b={punch:'Review which layers the punch actually contains. Compare epidermal and dermal markers independently. Missing appendages can reflect sampling depth.',superficial:'Expect uncertain coverage of deep dermis and follicles. Check retained structures before interpreting missing stromal groups.',excision:'Examine dermis, appendages and deeper tissue separately. Confirm subcutaneous coverage before transferring fine labels.',blister:'Check epidermal recovery and immune infiltration. Deep dermal and vascular labels need extra evidence in this preparation.',unknown:'Record the collection site and depth. Tissue processing can change the recovered cell mixture.'}
  note(fields08.biopsy[q.biopsy],b[q.biopsy],q.biopsy==='blister'?'R05':'SK1 A822')
  note('Sampling design',{lesion:'Separate inflammation from identity and compare with donor-matched unaffected tissue when available.',paired:'Keep pairs together when splitting donors. Compare activation within an agreed lineage across conditions.',control:'Keep nonlesional and healthy controls distinct in the sample metadata. A nonlesional biopsy can retain disease-associated expression.',unknown:'Record lesion status before interpreting a disease-associated expression program.'}[q.condition],'L3 R01')
 }
 if(deg)note('What the table can support',q.input==='top'?'A short list omits competing markers and the background for enrichment. An absent gene is not a negative marker. Check the full table before resolving subtypes.':'Keep the positive marker list for each contrast separate. Even a full DEG table lacks individual cells and cannot substitute for a reference-mapping matrix.','A820 A801')
 if(q.input==='panel')note('Targeted measurement','Audit segmentation and retained markers per label. Only a limited targeted-panel comparison is included here. Tissue and panel transferability are uncertain.','A819')
 else if(spot)note('Mixed spatial spots','Estimate cell-type composition. Do not interpret the dominant type as a single-cell identity. Check coordinates, histology and the raw counts.','A815')
 else if(q.platform==='nuclei')note('Nuclear expression','Prefer a matching nuclei reference. Check whether the distinguishing genes survive nuclear capture. A whole-cell reference needs an independent transfer test.','A816')
 else if(q.platform==='plate')note('Full-length chemistry','Confirm comparable gene identifiers, expression units and detection. Avoid assuming a model trained on droplet profiles transfers without evaluation.','A816 A812')
 else if(q.platform==='droplet')note('Droplet quality','Check ambient RNA, doublets and dissociation effects before naming a mixed cluster. These checks need cell-level information.','C24 C25 A821')
 else note('Unknown assay','Confirm capture chemistry and whether the assay measures cells or nuclei before comparing reference performance.','A816')
 if(q.ref==='mismatch'||q.ref==='coarse'&&!matched)note('Reference gap',q.ref==='coarse'?'Coarse labels cannot supervise a finer target. Run broad transfer first, then obtain within-lineage annotations.':'A mismatched reference is excluded from the shortlist. First verify tissue, species, capture protocol and label definitions.','A816 A817')
 if(!spot)note('Validation plan',goal==='rare'?'Report target precision and recall, false positives and the unassigned fraction. Withhold a target class to challenge forced labels.':goal==='subtype'?'Confirm the parent first. Evaluate sibling labels separately with per-class recall and macro F1. Withhold entire donors and keep ambiguous cells unresolved.':'Use independent donor or study splits. Report macro F1, per-class recall and the unassigned fraction. For cluster tables, evaluate broad cluster labels separately from per-cell accuracy.','A816 A817 A818')
 const rank=q.input==='panel'?['singler']:spot?['rctd']:deg?['anne','ora']:
  goal==='rare'?['scgate','scmap','scpred','singler','svm','scanvi','seurat']:
  goal==='subtype'?['seurat','singler','scanvi','scmap','sctype','garnett','cellassign','clustifyr','scpred','svm','celltypist','anne','sccatch','scn','actinn','ora']:
  ['seurat','singler','scanvi','celltypist','scmap','sctype','anne','clustifyr','svm','cellassign','sccatch','garnett','scpred','scn','actinn','ora']
 const results=data.advisor_methods.map(m=>{
  const block=[],req=m.requirements,why=[],prep=[]
  if(!m.inputs.split(' ').includes(q.input)){
   if(m.id==='rctd')block.push('Requires spatial spot counts and coordinates.')
   else if(spot)block.push('This workflow assumes individual cells or cell clusters. Spots can contain mixtures.')
   else if(q.input==='panel')block.push('This route has not been reviewed for a restricted spatial gene panel in v0.8.')
   else if(m.id==='ora')block.push('Supply a complete positive DEG list for each contrast.')
   else if(deg)block.push('Needs a cell-by-gene expression matrix. Ranked DEGs cannot recover individual cells.')
   else block.push('This implementation starts from raw counts. Recover the counts layer first.')
  }
  if(req==='ref'&&!matched)block.push(q.ref==='coarse'?'The reference lacks your requested label depth.':q.ref==='mismatch'?'The reference does not match the tissue or assay.':'Supply an independent labeled reference covering your target populations.')
  if(req==='skin'&&!built)block.push('The bundled ANNE-sc panels are restricted to human skin.')
  if(req==='adult'&&(!skin||q.species!=='adult'||q.platform!=='droplet'))block.push('The reviewed model route is restricted to adult human skin droplet profiles. Select and test another model for this context.')
  if(req==='panels'&&!own)block.push('Confirm tissue-appropriate marker definitions for this workflow, including exclusions where required.')
  if(m.id==='ora'){
   if(q.tested!=='yes')block.push('The tested gene background is missing.')
   if(!own&&(!built||goal!=='broad'))block.push('Supply target-specific marker sets. The bundled enrichment example uses broad human skin sets only.')
  }
  if(!m.purpose.split(' ').includes(goal)&&!spot&&m.id!=='rctd')block.push(goal==='rare'?'The reviewed route does not explicitly audit a rare target. Start with a target gate or evaluate a labeled reference.':'This is a targeted gate for a preselected population.')
  if(m.id==='celltypist'&&goal==='subtype')block.push('The healthy model may omit disease-specific subtypes. Confirm a finer reference or use broad labels first.')
  if(expression&&q.platform==='nuclei'&&['sccatch','actinn','garnett','scn','cellassign','scpred','sctype','clustifyr','scgate'].includes(m.id))block.push('Nuclear transfer for this workflow is outside the reviewed shortlist. Verify marker detectability in nuclei.')
  if(m.id==='anne'&&expression&&q.platform==='nuclei')block.push('The bundled panels have no validated nuclei-specific coverage. Check a matching reference first.')
  if(m.id==='ora'&&expression&&q.platform==='nuclei'&&!own)block.push('Supply nuclei-compatible marker sets for enrichment.')
  if(req==='ref')why.push('Your matching reference supplies '+(goal==='subtype'?'within-lineage':goal==='rare'?'target-cell':'population')+' labels.')
  if(req==='panels')why.push('Your curated signatures provide the biological definitions this approach needs.')
  if(m.id==='anne')why.push(deg?'Your human skin marker table can be reviewed directly, without a labeled matrix.':'Your human skin data can be summarized by cluster for a transparent marker check.')
  if(m.id==='ora')why.push('You have a tested gene background and a candidate marker panel.')
  if(m.id==='celltypist')why.push('A healthy adult skin model exists for this tissue and does not require your own training labels.')
  if(expression&&['anne','ora'].includes(m.id))prep.push('Cluster the cells and derive a positive RNA marker table first.')
  if(q.input==='counts'&&!['scanvi','cellassign','garnett','actinn'].includes(m.id))prep.push('Normalize a copy of the raw counts as required by the method.')
  if(q.input==='log'&&m.id==='celltypist')prep.push('Confirm log1p normalization to 10,000 per cell before using the model.')
  if(q.input==='panel')prep.push('Audit the measured genes shared with the reference before transfer.')
  if(q.input==='counts'&&m.id==='scanvi')prep.push('Check that technical batch is recorded separately from the disease label.')
  if(m.id==='ora'&&!own&&built)prep.push('The included broad human skin sets reproduce the atlas marker library, so this is a sensitivity check using shared evidence.')
  if(goal==='subtype')prep.push('Restrict the comparison to a verified parent lineage.')
  if(q.platform==='nuclei'&&expression)prep.push('Use nuclear profiles for validation and inspect nuclear marker coverage.')
  const native=q.workflow==='either'||m.runtime==='Browser'||(q.workflow==='r'?m.runtime==='R':m.runtime==='Python')
  if(!native)prep.push('This option requires switching to '+m.runtime+'.')
  // A complete, label-matched expression reference takes priority over a healthy preset.
  const order=m.id==='celltypist'&&matched?rank.length:rank.indexOf(m.id)
  const idx=m.id==='anne'?200:(order<0?100:order)+(native?0:30)
  return {...m,blocked:block,why:why.join(' '),prep,idx,native}
 }).sort((a,b)=>Number(!!a.blocked.length)-Number(!!b.blocked.length)||a.idx-b.idx||a.name.localeCompare(b.name))
 const ok=results.filter(r=>!r.blocked.length),blocked=results.filter(r=>r.blocked.length)
 const next=goal==='rare'&&deg?'Recover per-cell expression. A rare group can disappear in a cluster summary. Check a targeted gate or a matching reference with held-out positives.':spot?'Obtain a matching single-cell count reference with cell labels and coordinate-linked spot counts.':q.input==='panel'?'Check for a tissue-matched labeled reference with enough shared discriminating genes.':deg?'Recover the per-cell RNA matrix and a matching reference or curated lineage markers. A short table cannot measure rare-cell recovery.':q.platform==='nuclei'?'Find a labeled nuclei reference matched to tissue and target depth.':'Obtain an independent labeled reference or verify marker panels for the chosen tissue and target.'
 const lenses=spot?['SP']:q.input==='panel'?['XE','UN']:deg?['DE','AB']:[...(goal==='rare'||q.tissue==='blood'?['IM','UN']:['OP','AB']),'OP','UN']
 return {ok,blocked,context,next,lenses:[...new Set(lenses)],goal}
}
