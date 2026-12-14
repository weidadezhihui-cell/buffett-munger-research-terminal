/* ===== Statement schema + cross-statement linkage map ===== */
/* type: s=section header, i=item, n=indented item, T=total, m=memo */
const ROWS = {
is:[
 {t:"s", zh:"收入与毛利", en:"Revenue & Gross Profit"},
 {t:"i", k:"revenue",       zh:"营业收入",             en:"Revenue",                      lk:"revenue"},
 {t:"n", k:"cogs",          zh:"营业成本",             en:"Cost of Revenue",              lk:"cogs", neg:1},
 {t:"T", k:"grossProfit",   zh:"毛利润",               en:"Gross Profit",                 lk:"grossProfit"},
 {t:"s", zh:"经营费用", en:"Operating Expenses"},
 {t:"n", k:"rd",            zh:"研发费用",             en:"Research & Development",       lk:"opexSbc", neg:1},
 {t:"n", k:"sga",           zh:"销售及管理费用",       en:"Selling, G&A",                 lk:"opexSbc", neg:1},
 {t:"n", k:"otherOpex",     zh:"其他营业费用",         en:"Other Operating Expense",      neg:1},
 {t:"T", k:"ebit",          zh:"营业利润 (EBIT)",      en:"Operating Income (EBIT)",      lk:"ebit"},
 {t:"s", zh:"营业外项目", en:"Below the Line"},
 {t:"m", k:"daMemo",        zh:"其中：折旧与摊销（备查）", en:"memo: Depreciation & Amortization", lk:"da"},
 {t:"n", k:"interestInc",   zh:"利息收入",             en:"Interest Income",              lk:"interestInc"},
 {t:"n", k:"interestExp",   zh:"利息费用",             en:"Interest Expense",             lk:"debt", neg:1},
 {t:"n", k:"otherInc",      zh:"其他收益/损失",        en:"Other Income / (Expense)"},
 {t:"T", k:"pretax",        zh:"税前利润",             en:"Pre-tax Income",               lk:"tax"},
 {t:"n", k:"tax",           zh:"所得税费用",           en:"Income Tax Expense",           lk:"tax", neg:1},
 {t:"n", k:"minority",      zh:"减：少数股东损益",     en:"Less: Non-controlling Interests", neg:1},
 {t:"T", k:"netIncome",     zh:"净利润",               en:"Net Income",                   lk:"netIncome"},
 {t:"s", zh:"每股数据", en:"Per Share"},
 {t:"i", k:"epsDiluted",    zh:"稀释每股收益",         en:"Diluted EPS",                  lk:"buyback", f:"eps"},
 {t:"i", k:"sharesDiluted", zh:"稀释加权股数",         en:"Diluted Shares",               lk:"buyback", f:"sh"}
],
bs:[
 {t:"s", zh:"流动资产", en:"Current Assets"},
 {t:"i", k:"cash",          zh:"现金及现金等价物",     en:"Cash & Equivalents",           lk:"cashRoll"},
 {t:"i", k:"sti",           zh:"短期投资",             en:"Short-term Investments",       lk:"interestInc"},
 {t:"i", k:"ar",            zh:"应收账款",             en:"Accounts Receivable",          lk:"ar"},
 {t:"i", k:"inventory",     zh:"存货",                 en:"Inventories",                  lk:"inventory"},
 {t:"i", k:"otherCA",       zh:"其他流动资产",         en:"Other Current Assets"},
 {t:"T", k:"totalCA",       zh:"流动资产合计",         en:"Total Current Assets"},
 {t:"s", zh:"非流动资产", en:"Non-current Assets"},
 {t:"i", k:"ppe",           zh:"固定资产净额",         en:"Property, Plant & Equipment",  lk:"ppe"},
 {t:"i", k:"lti",           zh:"长期投资",             en:"Long-term Investments",        lk:"interestInc"},
 {t:"i", k:"goodwill",      zh:"商誉及无形资产",       en:"Goodwill & Intangibles",       lk:"acq"},
 {t:"i", k:"otherNCA",      zh:"其他非流动资产",       en:"Other Non-current Assets"},
 {t:"T", k:"totalAssets",   zh:"资产总计",             en:"Total Assets",                 lk:"bsIdentity"},
 {t:"s", zh:"流动负债", en:"Current Liabilities"},
 {t:"i", k:"ap",            zh:"应付账款",             en:"Accounts Payable",             lk:"ap"},
 {t:"i", k:"stDebt",        zh:"短期有息负债",         en:"Short-term Debt",              lk:"debt"},
 {t:"i", k:"otherCL",       zh:"其他流动负债",         en:"Other Current Liabilities"},
 {t:"T", k:"totalCL",       zh:"流动负债合计",         en:"Total Current Liabilities"},
 {t:"s", zh:"非流动负债", en:"Non-current Liabilities"},
 {t:"i", k:"ltDebt",        zh:"长期有息负债",         en:"Long-term Debt",               lk:"debt"},
 {t:"i", k:"otherNCL",      zh:"其他非流动负债",       en:"Other Non-current Liabilities"},
 {t:"T", k:"totalLiab",     zh:"负债合计",             en:"Total Liabilities",            lk:"bsIdentity"},
 {t:"s", zh:"股东权益", en:"Shareholders' Equity"},
 {t:"i", k:"paidIn",        zh:"股本及资本公积",       en:"Common Stock & Paid-in Capital", lk:"equity"},
 {t:"i", k:"retained",      zh:"留存收益",             en:"Retained Earnings",            lk:"netIncome"},
 {t:"i", k:"aoci",          zh:"其他综合收益",         en:"Accum. Other Comp. Income"},
 {t:"T", k:"equity",        zh:"股东权益合计",         en:"Total Shareholders' Equity",   lk:"equity"}
],
cf:[
 {t:"s", zh:"经营活动", en:"Operating Activities"},
 {t:"i", k:"cfNetIncome",   zh:"净利润",               en:"Net Income",                   lk:"netIncome"},
 {t:"n", k:"cfDa",          zh:"加：折旧与摊销",       en:"+ Depreciation & Amortization",lk:"da"},
 {t:"n", k:"cfSbc",         zh:"加：股权激励费用",     en:"+ Stock-based Compensation",   lk:"opexSbc"},
 {t:"n", k:"cfDeferredTax", zh:"加：递延所得税",       en:"+ Deferred Taxes",             lk:"tax"},
 {t:"n", k:"cfOtherNonCash",zh:"加：其他非现金项目",   en:"+ Other Non-cash Items"},
 {t:"n", k:"cfChgAr",       zh:"营运资本：应收变动",   en:"Δ Accounts Receivable",        lk:"ar"},
 {t:"n", k:"cfChgInv",      zh:"营运资本：存货变动",   en:"Δ Inventories",                lk:"inventory"},
 {t:"n", k:"cfChgAp",       zh:"营运资本：应付变动",   en:"Δ Accounts Payable",           lk:"ap"},
 {t:"n", k:"cfChgOtherWc",  zh:"营运资本：其他变动",   en:"Δ Other Working Capital"},
 {t:"T", k:"ocf",           zh:"经营活动现金流净额",   en:"Cash from Operations",         lk:"ocf"},
 {t:"s", zh:"投资活动", en:"Investing Activities"},
 {t:"i", k:"capex",         zh:"资本支出",             en:"Capital Expenditures",         lk:"capex"},
 {t:"i", k:"acquisitions",  zh:"收购支出",             en:"Acquisitions, net",            lk:"acq"},
 {t:"i", k:"investOther",   zh:"投资买卖净额及其他",   en:"Investments & Other, net",     lk:"interestInc"},
 {t:"T", k:"icf",           zh:"投资活动现金流净额",   en:"Cash from Investing",          lk:"cashRoll"},
 {t:"s", zh:"筹资活动", en:"Financing Activities"},
 {t:"i", k:"debtIssued",    zh:"取得借款",             en:"Debt Issued",                  lk:"debt"},
 {t:"i", k:"debtRepaid",    zh:"偿还借款",             en:"Debt Repaid",                  lk:"debt"},
 {t:"i", k:"buyback",       zh:"股份回购",             en:"Share Repurchases",            lk:"buyback"},
 {t:"i", k:"dividends",     zh:"现金分红",             en:"Dividends Paid",               lk:"dividends"},
 {t:"i", k:"finOther",      zh:"其他筹资活动",         en:"Other Financing"},
 {t:"T", k:"fincf",         zh:"筹资活动现金流净额",   en:"Cash from Financing",          lk:"cashRoll"},
 {t:"s", zh:"现金变动", en:"Change in Cash"},
 {t:"i", k:"fxEffect",      zh:"汇率变动影响",         en:"FX Effect",                    lk:"cashRoll"},
 {t:"T", k:"netChange",     zh:"现金净变动",           en:"Net Change in Cash",           lk:"cashRoll"},
 {t:"T", k:"cashEnd",       zh:"期末现金余额",         en:"Ending Cash Balance",          lk:"cashRoll"}
]};

/* ===== Linkage groups =====
   m: [statement, rowKey, role]  role 1 = primary source
*/
const LINKS = {
 netIncome:{
  zh:"净利润：贯穿三表的主轴", en:"Net Income: the spine of all three statements",
  m:[["is","netIncome",1],["cf","cfNetIncome",1],["bs","retained",1]],
  bz:"利润表的最后一行，同时是现金流量表经营活动的起点，也是资产负债表留存收益的增量来源。净利润留在公司里，就变成留存收益；分出去，就变成分红。这条线不通，报表一定有问题。",
  be:"The last line of the income statement is also the first line of the cash flow statement and the source of the change in retained earnings. Earnings kept inside the company become retained earnings; earnings paid out become dividends.",
  eq:"期末留存收益 = 期初留存收益 + 净利润 − 分红 − 回购注销",
  eqe:"Ending retained earnings = Beginning + Net income − Dividends − Buyback retirement",
  nz:"巴菲特的「一美元检验」：公司每留存一美元利润，市值是否至少增加一美元？",
  ne:"Buffett's one-dollar test: has every dollar retained created at least a dollar of market value?"
 },
 da:{
  zh:"折旧与摊销：不花钱的费用", en:"D&A: the expense that doesn't spend cash",
  m:[["cf","cfDa",1],["is","daMemo",1],["is","cogs",0],["is","sga",0],["bs","ppe",1]],
  bz:"折旧摊销按资产用途已经计入营业成本和管理费用，压低了 EBIT 与净利润，但当期并未流出现金，所以现金流量表要加回。同时它在资产负债表上逐年降低固定资产和无形资产的账面净值。",
  be:"D&A is already buried inside cost of revenue and operating expenses — it lowers EBIT and net income without any cash leaving. The cash flow statement therefore adds it back, while the balance sheet writes PP&E and intangibles down year by year.",
  eq:"EBITDA = EBIT + D&A　　期末PP&E = 期初PP&E + CapEx − 折旧 ± 处置",
  eqe:"EBITDA = EBIT + D&A　　Ending PP&E = Beginning + CapEx − Depreciation ± Disposals",
  nz:"巴菲特反对用 EBITDA 衡量盈利能力：折旧对应的是迟早要重新花出去的钱，把它加回等于假装机器永远不会老。",
  ne:"Buffett rejects EBITDA as a measure of earning power: depreciation stands for cash you will have to spend again, and adding it back pretends machines never wear out."
 },
 capex:{
  zh:"资本支出：维持 vs 增长", en:"CapEx: maintenance vs growth",
  m:[["cf","capex",1],["bs","ppe",1],["cf","cfDa",0],["is","daMemo",0]],
  bz:"资本支出在投资活动中流出现金，转化为资产负债表上的固定资产；它不直接进利润表，而是在未来若干年以折旧的形式分期进入。巴菲特关心的切分是：其中多少只是为了守住现有的生意（维持性），多少是为了扩张（增长性）。只有扣掉维持性的那部分，剩下的才真正属于股东。",
  be:"CapEx leaves as cash in investing, lands on the balance sheet as PP&E, and only reaches the income statement later, as depreciation. Buffett's split: how much merely defends today's business, and how much buys growth. Only what is left after maintenance belongs to the owner.",
  eq:"FCF = OCF − CapEx　　Owner Earnings = 净利润 + D&A − 维持性CapEx − 维持性ΔNWC",
  eqe:"FCF = OCF − CapEx　　Owner Earnings = NI + D&A − Maintenance CapEx − Maintenance ΔNWC",
  nz:"CapEx 长期高于 D&A，可能是扩张，也可能是这门生意本身吞钱。看 ROIC 和 ROIIC 才能分辨是哪一种。",
  ne:"CapEx persistently above D&A can mean expansion — or a business that simply eats cash. ROIC and ROIIC tell you which."
 },
 revenue:{
  zh:"营业收入：一切的起点", en:"Revenue: where everything starts",
  m:[["is","revenue",1],["bs","ar",1],["is","grossProfit",0]],
  bz:"收入确认时若尚未收到现金，就留在资产负债表的应收账款里。所以收入的质量，要看它多快变成现金。应收增速长期快于收入增速，往往意味着在放宽信用条件换销量。",
  be:"Revenue recognised but not yet collected sits in receivables. The quality of revenue is how fast it becomes cash — receivables growing faster than sales usually means credit is being loosened to buy volume.",
  eq:"应收周转天数 = 应收账款 / 营业收入 × 365",
  eqe:"Days sales outstanding = Receivables / Revenue × 365"
 },
 grossProfit:{
  zh:"毛利率：定价权的温度计", en:"Gross margin: the thermometer of pricing power",
  m:[["is","grossProfit",1],["is","revenue",0],["is","cogs",0]],
  bz:"毛利率是护城河最直接的财务痕迹。能在成本上涨时把涨价转嫁给客户、毛利率仍然稳定甚至上升的公司，才具备巴菲特说的定价权。毛利率逐年下滑，通常意味着竞争正在侵蚀护城河。",
  be:"Gross margin is the most direct financial trace of a moat. A company that can pass cost inflation to customers and hold or raise its margin has what Buffett calls pricing power. A margin that slides year after year usually means competition is eating the moat.",
  eq:"毛利率 = 毛利润 / 营业收入",
  eqe:"Gross margin = Gross profit / Revenue"
 },
 cogs:{
  zh:"营业成本：连接存货与应付", en:"Cost of revenue: inventory meets payables",
  m:[["is","cogs",1],["bs","inventory",1],["bs","ap",1],["cf","cfChgInv",0],["cf","cfChgAp",0],["cf","cfDa",0]],
  bz:"采购与生产先变成存货留在资产负债表上，只有卖出去的那部分才结转进营业成本。供应商给的账期留在应付账款里。营业成本里还包含生产设备的折旧——这就是折旧「藏」在利润表里的地方。",
  be:"Purchases become inventory on the balance sheet first; only what is sold flows into cost of revenue. Supplier credit sits in payables, and factory depreciation hides inside this line too.",
  eq:"营业成本 = 期初存货 + 本期采购 − 期末存货　　NWC = 存货 + 应收 − 应付",
  eqe:"COGS = Beginning inventory + Purchases − Ending inventory　　NWC = Inventory + AR − AP"
 },
 ebit:{
  zh:"EBIT → NOPAT：ROIC 的分子", en:"EBIT → NOPAT: the numerator of ROIC",
  m:[["is","ebit",1],["is","revenue",0],["is","cogs",0],["is","rd",0],["is","sga",0],["is","tax",0]],
  bz:"EBIT 衡量的是这门生意本身赚钱的能力，与资本结构无关——不管用债还是用股东的钱，经营层面赚的就是这么多。扣掉正常化税负后得到 NOPAT，它是 ROIC 的分子，也是跨公司、跨行业比较效率的共同语言。",
  be:"EBIT measures what the business itself earns, independent of how it is financed. Taxed at a normalised rate it becomes NOPAT — the numerator of ROIC and the common language for comparing efficiency across companies.",
  eq:"NOPAT = EBIT × (1 − 正常化税率)　　ROIC = NOPAT / 平均投入资本",
  eqe:"NOPAT = EBIT × (1 − normalised tax rate)　　ROIC = NOPAT / Average invested capital"
 },
 ar:{
  zh:"应收账款：纸面利润的去处", en:"Receivables: where paper profit waits",
  m:[["bs","ar",1],["is","revenue",1],["cf","cfChgAr",1]],
  bz:"应收账款增加，说明利润里有一部分还只是纸面上的，现金尚未到手，所以现金流量表要减去这笔增量。这是净利润与经营现金流之间最常见的裂口来源。",
  be:"When receivables rise, part of reported profit is still on paper, so the cash flow statement subtracts the increase. This is the most common gap between net income and operating cash flow.",
  eq:"ΔAR ↑ → 经营现金流 ↓　　应收周转天数 = AR / 收入 × 365",
  eqe:"ΔAR up → operating cash flow down　　DSO = AR / Revenue × 365"
 },
 inventory:{
  zh:"存货：压在仓库里的现金", en:"Inventory: cash sitting in the warehouse",
  m:[["bs","inventory",1],["is","cogs",1],["cf","cfChgInv",1]],
  bz:"存货增加占用现金，在现金流量表中是负向调整。存货增速长期快于收入增速，往往是需求转弱或产品滞销的先行信号——对半导体、服装、零售尤其重要。",
  be:"Rising inventory consumes cash and is a negative adjustment in the cash flow statement. Inventory growing faster than sales is an early warning of softening demand — especially in semis, apparel and retail.",
  eq:"存货周转天数 = 存货 / 营业成本 × 365",
  eqe:"Days inventory = Inventory / COGS × 365"
 },
 ap:{
  zh:"应付账款：供应商的无息贷款", en:"Payables: an interest-free loan from suppliers",
  m:[["bs","ap",1],["is","cogs",1],["cf","cfChgAp",1]],
  bz:"应付账款增加意味着现金暂时留在公司，现金流量表为正向调整。应付大、应收和存货小，是议价能力强的典型财务特征——这类公司用上下游的钱做生意，营运资本甚至为负。",
  be:"Rising payables keep cash inside the company — a positive adjustment. Large payables with small receivables and inventory is the signature of bargaining power: the business runs on other people's money, sometimes with negative working capital.",
  eq:"NWC = 存货 + 应收 − 应付；NWC 为负 = 增长反而释放现金",
  eqe:"NWC = Inventory + AR − AP; negative NWC means growth releases cash"
 },
 ocf:{
  zh:"经营现金流：利润的现金检验", en:"Operating cash flow: the cash test of profit",
  m:[["cf","ocf",1],["is","netIncome",1],["cf","cfDa",0],["cf","cfChgAr",0],["cf","cfChgInv",0],["cf","cfChgAp",0]],
  bz:"净利润加回非现金费用、再扣掉营运资本的占用，就是经营现金流。长期看，经营现金流应当稳定地高于净利润（因为有折旧加回）。如果净利润持续增长而经营现金流不跟，几乎总是盈利质量出了问题。",
  be:"Net income plus non-cash charges minus the working capital it ties up gives operating cash flow. Over time OCF should sit comfortably above net income thanks to D&A. Profit rising while cash flow does not is almost always an earnings-quality problem.",
  eq:"OCF ≈ 净利润 + D&A − ΔNWC　　现金转化率 = OCF / 净利润",
  eqe:"OCF ≈ Net income + D&A − ΔNWC　　Cash conversion = OCF / Net income"
 },
 cashRoll:{
  zh:"现金勾稽：三表最硬的一条线", en:"The cash roll-forward: the hardest link of all",
  m:[["cf","netChange",1],["cf","cashEnd",1],["bs","cash",1],["cf","ocf",0],["cf","icf",0],["cf","fincf",0]],
  bz:"经营、投资、筹资三大活动的现金净额相加，再加上汇率影响，必须精确等于资产负债表现金科目的期间变动。这是三张表之间唯一不容许任何估计和判断的恒等式——对不上，报表就有问题。",
  be:"Operating, investing and financing cash flows plus FX must equal the change in the balance sheet cash line, to the dollar. It is the one identity across the three statements that leaves no room for estimates — if it doesn't tie, something is wrong.",
  eq:"期末现金 = 期初现金 + OCF + 投资CF + 筹资CF ± 汇率影响 ≡ 资产负债表「现金及等价物」",
  eqe:"Ending cash = Beginning + CFO + CFI + CFF ± FX ≡ balance sheet “Cash & equivalents”"
 },
 debt:{
  zh:"有息债务：三表闭环", en:"Debt: a complete loop across the statements",
  m:[["bs","stDebt",1],["bs","ltDebt",1],["cf","debtIssued",1],["cf","debtRepaid",1],["is","interestExp",1]],
  bz:"借款和偿还在筹资活动中进出现金，余额停在资产负债表的短期与长期债务里，这些债务再以利息费用的形式每年进入利润表。巴菲特要求企业在最坏的年份也能轻松付息——他宁可要一家低杠杆、回报稍低的公司。",
  be:"Borrowing and repayment move cash in financing, the balance rests in short- and long-term debt, and that debt returns to the income statement every year as interest. Buffett wants a company that can cover interest comfortably in its worst year — he prefers low leverage even at a lower return.",
  eq:"利息覆盖倍数 = EBIT / 利息费用　　净债务 = 有息债务 − 现金及可变现投资",
  eqe:"Interest coverage = EBIT / Interest expense　　Net debt = Debt − Cash & liquid investments"
 },
 buyback:{
  zh:"回购：只有买得便宜才算数", en:"Buybacks: only value-creating if cheap",
  m:[["cf","buyback",1],["bs","paidIn",1],["bs","retained",0],["is","sharesDiluted",1],["is","epsDiluted",1]],
  bz:"回购用现金换回自己的股份，冲减权益、减少股数，从而抬高每股收益和每股内在价值——但这一切的前提是回购价格低于内在价值。高价回购是把留下股东的钱送给卖出的股东。",
  be:"Buybacks swap cash for the company's own shares, reducing equity and share count and lifting per-share earnings and per-share value — but only if the price paid is below intrinsic value. Overpaying hands the stayers' money to the sellers.",
  eq:"回购均价 ≈ 回购金额 / 回购股数　　价值创造 ⟺ 回购价 < 保守估计的内在价值",
  eqe:"Avg buyback price ≈ Dollars spent / Shares retired　　Value created ⟺ price < conservative intrinsic value",
  nz:"注意：股数净减少 = 回购股数 − 股权激励新发股数。很多公司回购只是在抵消稀释，并没有真正减少股本。",
  ne:"Watch the net: shares retired minus shares issued to employees. Many buybacks only offset dilution rather than shrinking the share count."
 },
 dividends:{
  zh:"分红：现金真正离开公司", en:"Dividends: cash actually leaves",
  m:[["cf","dividends",1],["bs","retained",1],["is","netIncome",0]],
  bz:"分红在筹资活动中流出现金，并直接冲减留存收益。巴菲特的逻辑：只要公司每留存一美元能创造超过一美元的市值，就不该分红；做不到，就该把钱还给股东。",
  be:"Dividends leave as financing cash and reduce retained earnings directly. Buffett's rule: as long as each retained dollar creates more than a dollar of value, don't pay it out; when it can't, give it back.",
  eq:"派息率 = 分红 / 净利润　　更可靠的口径：分红 / 所有者收益",
  eqe:"Payout ratio = Dividends / Net income　　A better test: Dividends / Owner earnings"
 },
 opexSbc:{
  zh:"股权激励：最容易被忽略的成本", en:"Stock comp: the most-ignored real cost",
  m:[["cf","cfSbc",1],["is","rd",1],["is","sga",1],["bs","paidIn",1],["is","sharesDiluted",0]],
  bz:"股权激励已经作为费用计入研发和销售管理费用，压低了净利润；因为不付现金，现金流量表又把它加回。但它用股份支付薪酬，实实在在稀释了你的持股——把它当作非现金项目加回，会系统性高估自由现金流。",
  be:"Stock comp is expensed inside R&D and SG&A, so it lowers net income; because no cash moves, the cash flow statement adds it back. But it pays people in your shares. Treating it as non-cash systematically overstates free cash flow.",
  eq:"调整后 FCF = OCF − CapEx − 股权激励（或：用净减少股数衡量真实稀释）",
  eqe:"Adjusted FCF = OCF − CapEx − SBC (or measure the true dilution in net share count)",
  nz:"巴菲特：如果期权不是报酬，那是什么？如果报酬不是费用，那是什么？如果费用不该进利润表，那该进哪？",
  ne:"Buffett: if options aren't compensation, what are they? If compensation isn't an expense, what is it? And if expenses shouldn't go into earnings, where should they go?"
 },
 tax:{
  zh:"所得税：从 EBIT 走到 NOPAT", en:"Tax: from EBIT to NOPAT",
  m:[["is","tax",1],["is","pretax",1],["cf","cfDeferredTax",1],["is","ebit",0]],
  bz:"报表上的有效税率常被一次性项目、海外税率和递延税扰动。估值时应使用「正常化税率」——通常取法定税率或过去 5 年有效税率的中位数，避免某一年的税收红利被外推成永久的。",
  be:"The effective rate on the statements is distorted by one-offs, foreign mix and deferrals. For valuation use a normalised rate — the statutory rate or the median of the last five years — so one lucky tax year isn't extrapolated forever.",
  eq:"有效税率 = 所得税 / 税前利润　　NOPAT = EBIT × (1 − 正常化税率)",
  eqe:"Effective rate = Tax / Pre-tax income　　NOPAT = EBIT × (1 − normalised rate)"
 },
 equity:{
  zh:"股东权益：所有变动的汇合处", en:"Equity: where every change lands",
  m:[["bs","equity",1],["bs","paidIn",1],["bs","retained",1],["bs","aoci",0],["is","netIncome",0],["cf","buyback",0],["cf","dividends",0]],
  bz:"股东权益是一张「变动表」：净利润加进来，分红和回购拿出去，股权激励发新股加进来，汇率与可供出售金融资产的浮盈浮亏走其他综合收益。看懂权益的变动，就看懂了管理层把钱用去了哪里。",
  be:"Equity is really a statement of changes: profit in, dividends and buybacks out, stock comp issues new shares in, and FX and mark-to-market swings pass through OCI. Read the change in equity and you have read management's capital allocation.",
  eq:"期末权益 = 期初权益 + 净利润 − 分红 − 回购 + 增发/股权激励 ± 其他综合收益",
  eqe:"Ending equity = Beginning + Net income − Dividends − Buybacks + Issuance/SBC ± OCI"
 },
 ppe:{
  zh:"固定资产：资本密集度的刻度", en:"PP&E: the gauge of capital intensity",
  m:[["bs","ppe",1],["cf","capex",1],["cf","cfDa",1],["is","daMemo",0]],
  bz:"固定资产是资本支出的沉淀、折旧的来源。固定资产 / 营业收入的比值，衡量这门生意每赚一块钱需要先压多少资本进去——巴菲特偏好这个比值低、且不随通胀上升的公司。",
  be:"PP&E is where capex settles and depreciation comes from. PP&E over revenue tells you how much capital must be sunk for each dollar of sales — Buffett favours businesses where that ratio is low and doesn't climb with inflation.",
  eq:"期末PP&E = 期初PP&E + CapEx − 折旧 ± 处置　　资本密集度 = PP&E / 收入",
  eqe:"Ending PP&E = Beginning + CapEx − Depreciation ± Disposals　　Intensity = PP&E / Revenue"
 },
 bsIdentity:{
  zh:"会计恒等式：资产 = 负债 + 所有者权益", en:"The accounting identity: Assets = Liabilities + Equity",
  m:[["bs","totalAssets",1],["bs","totalLiab",1],["bs","equity",1]],
  bz:"资产负债表回答的是「钱从哪来、变成了什么」。右边是资金来源（债权人出的和股东出的），左边是这些钱变成的资产。这个等式永远成立，它不是一个需要验证的结论，而是复式记账的定义。巴菲特读资产负债表的角度是：右边的负债结构决定公司能否熬过最坏的年份，左边的资产结构决定这门生意有多重。",
  be:"The balance sheet answers where the money came from and what it became. The right side is the sources — creditors and owners — and the left is what those funds turned into. The identity always holds; it is the definition of double-entry, not a conclusion to verify. Buffett reads the right side for whether the company survives its worst year, and the left for how heavy the business is.",
  eq:"资产 = 负债 + 股东权益　　股东权益 = 资产 − 负债（账面价值）",
  eqe:"Assets = Liabilities + Equity　　Equity = Assets − Liabilities (book value)"
 },
 acq:{
  zh:"收购与商誉", en:"Acquisitions & goodwill",
  m:[["cf","acquisitions",1],["bs","goodwill",1]],
  bz:"收购支付的对价高于被收购方可辨认净资产公允价值的部分，形成商誉，留在资产负债表上。商誉不摊销，只做减值测试——大额商誉减值，等于管理层公开承认当初买贵了。",
  be:"Whatever is paid above the fair value of identifiable net assets becomes goodwill on the balance sheet. Goodwill isn't amortised, only tested for impairment — a large write-down is management admitting in public that it overpaid.",
  eq:"收购支出应计入再投资：再投资率 = (CapEx − D&A + ΔNWC + 收购) / NOPAT",
  eqe:"Acquisitions count as reinvestment: Reinvestment rate = (CapEx − D&A + ΔNWC + Acquisitions) / NOPAT"
 },
 interestInc:{
  zh:"现金与投资产生的收益", en:"Income from cash and investments",
  m:[["is","interestInc",1],["bs","cash",1],["bs","sti",1],["bs","lti",0],["cf","investOther",0]],
  bz:"大额现金和金融资产带来的利息与投资收益，并不来自主营业务。估值时应把「超额现金」及其收益从经营口径里剥离出来单独计价，否则会把一家平庸的生意误判成高回报的生意。",
  be:"Interest and investment income from a large cash pile isn't produced by the operating business. Strip excess cash and its income out and value them separately, or a mediocre business will look like a high-return one.",
  eq:"投入资本 IC = 权益 + 有息债务 − 超额现金　　超额现金 = 现金及投资 − 经营所需现金",
  eqe:"Invested capital = Equity + Debt − Excess cash　　Excess cash = Cash & investments − operating cash need"
 },
 /* derived-metric groups, triggered from the framework / metric views */
 m_nopat:{zh:"NOPAT 的来源",en:"Where NOPAT comes from",m:[["is","ebit",1],["is","tax",1]],bz:"NOPAT 只用利润表的两行：EBIT 和正常化税率。",be:"NOPAT needs only two income statement lines: EBIT and a normalised tax rate.",eq:"NOPAT = EBIT × (1 − t)",eqe:"NOPAT = EBIT × (1 − t)"},
 m_nwc:{zh:"营运资本的来源",en:"Where working capital comes from",m:[["bs","inventory",1],["bs","ar",1],["bs","ap",1],["cf","cfChgInv",0],["cf","cfChgAr",0],["cf","cfChgAp",0]],bz:"经营占用资金 = 存货 + 应收 − 应付。它的变动直接决定经营现金流与净利润之间的差距。",be:"Operating capital tied up = inventory + receivables − payables. Its change drives the gap between profit and cash.",eq:"NWC = 存货 + 应收 − 应付",eqe:"NWC = Inventory + AR − AP"},
 m_ic:{zh:"投入资本的来源",en:"Where invested capital comes from",m:[["bs","equity",1],["bs","stDebt",1],["bs","ltDebt",1],["bs","cash",1],["bs","sti",0]],bz:"投入资本 = 股东权益 + 有息债务 − 超额现金，衡量这门生意实际占用了多少资本。",be:"Invested capital = equity + debt − excess cash: the capital the business actually ties up.",eq:"IC = 权益 + 债务 − 超额现金",eqe:"IC = Equity + Debt − Excess cash"},
 m_oe:{zh:"所有者收益的来源",en:"Where owner earnings come from",m:[["is","netIncome",1],["cf","cfDa",1],["cf","capex",1],["cf","cfChgAr",0],["cf","cfChgInv",0],["cf","cfChgAp",0]],bz:"所有者收益跨越三张表：净利润来自利润表，折旧与资本支出来自现金流量表，营运资本的占用来自资产负债表的变动。",be:"Owner earnings reach across all three statements: profit from the income statement, D&A and capex from the cash flow statement, working capital from the balance sheet.",eq:"OE = 净利润 + D&A − 维持性CapEx − 维持性ΔNWC",eqe:"OE = NI + D&A − Maintenance CapEx − Maintenance ΔNWC"},
 m_fcf:{zh:"自由现金流的来源",en:"Where free cash flow comes from",m:[["cf","ocf",1],["cf","capex",1]],bz:"最常用的口径，但它不区分维持性与增长性资本支出——高增长公司的 FCF 会被低估。",be:"The common definition — but it doesn't separate maintenance from growth capex, so fast-growing companies look worse than they are.",eq:"FCF = OCF − CapEx",eqe:"FCF = OCF − CapEx"},
 m_roic:{zh:"ROIC 的来源",en:"Where ROIC comes from",m:[["is","ebit",1],["is","tax",0],["bs","equity",1],["bs","ltDebt",0],["bs","stDebt",0],["bs","cash",0]],bz:"分子来自利润表（EBIT→NOPAT），分母来自资产负债表（权益+债务−超额现金）。这是利润表与资产负债表交汇的那个点。",be:"The numerator comes from the income statement (EBIT→NOPAT), the denominator from the balance sheet (equity + debt − excess cash). This is where the two meet.",eq:"ROIC = NOPAT / 平均投入资本",eqe:"ROIC = NOPAT / Average invested capital"}
};
