import type { Bi, Mitigation, ReefDef, ReefId, SignalDef, StageId } from "./types";

export const STAGE_LABEL: Record<StageId, Bi> = {
  inquiry: { en: "Inquiry", zh: "询盘" },
  vetting: { en: "Vetting", zh: "核实" },
  sample: { en: "Samples", zh: "样品" },
  terms: { en: "Terms", zh: "条款" },
  production: { en: "Production", zh: "生产" },
  shipping: { en: "Shipping", zh: "出运" },
  arrival: { en: "Arrival", zh: "到港" },
  payment: { en: "Payment", zh: "收款" },
};

const r = (...xs: RegExp[]) => xs;

/**
 * The signal vocabulary. It was drawn up after reading the Zhihu corpus, so every
 * signal here appears in at least one real post. Patterns cover Chinese and English
 * because deal papers mix both.
 */
export const SIGNALS: SignalDef[] = [
  // Who is the buyer
  { id: "big_order_bait", polarity: "risk", stage: "inquiry", label: { en: "Very large order from a stranger", zh: "陌生客户开口就是大单" }, hint: "An unknown buyer opens with an unusually large order, long SKU list or promises of big repeat volume.",
    patterns: r(/大(额)?订?单|数量很大|年采购量|政府(的)?订单|下(很多|更多)订?单|长期(大量)?采购/, /long[- ]term cooperation|large (order|quantity|volume)|huge order|bulk order|annual (volume|purchase)/i) },
  { id: "first_order", polarity: "risk", stage: "inquiry", label: { en: "First order with this buyer", zh: "新客户首单" }, hint: "No completed order with this buyer yet.",
    patterns: r(/新客户|第一(单|次合作|笔)|首单|初次合作|陌生(客户|用户)|从来没成交过/, /first order|new (customer|client|buyer)|trial order|first[- ]time buyer/i) },
  { id: "old_customer", polarity: "risk", stage: "inquiry", label: { en: "Long-standing customer", zh: "合作多年的老客户" }, hint: "Buyer has ordered and paid before, often for years. Not protective on its own: many defaults in the corpus are old customers.",
    patterns: r(/合作(了)?[一二两三四五六七八九十\d]+年(多)?(的)?(老)?(希腊|迪拜|国外)?客户|老(客户|买家).{0,14}(要求|提出|突然|拒不|不付|上了一课|说要)|(马来西亚|合作.{0,4})的老客户|翻单客户|之前.{0,6}(交易|合作)(过)?多次|和.{0,8}客户合作[一二两三四五六七八九十\d]+年/, /(repeat|regular|long[- ]term|existing|old) (customer|client|buyer)|(years?|orders?) (of|with) (cooperation|this buyer)/i) },
  { id: "bait_small_orders", polarity: "risk", stage: "terms", label: { en: "Small clean orders, then a big one on looser terms", zh: "小单守信后突然放大单" }, hint: "One or more small orders were paid promptly, and the buyer now wants a much larger order, usually with easier payment terms.",
    patterns: r(/(小单|小额订单|试单|第一柜|前(几|两|三|二)(单|笔)).{0,40}(大单|大额|续订|又下|突然|后续)/, /(放长线|建立信任).{0,30}(大单|大额)/, /(first|trial|small) orders? .{0,60}(then|now|next).{0,40}(large|big|bigger|containers?)/i) },
  { id: "lookalike_email", polarity: "risk", stage: "vetting", label: { en: "Email domain almost matches the real one", zh: "邮箱域名高仿、只差一个字母" }, hint: "The sender's address or domain differs slightly from the known one, or an unfamiliar address has been copied on the thread.",
    patterns: r(/相似域名|高仿(的)?邮箱|仿冒(的)?(邮箱|域名)|(只|仅)?差(了)?一个字母|邮箱(后缀|不是他的)|抄送(名单)?.{0,12}(陌生|不认识|存在了)/, /lookalike|look-alike|spoof(ed)? (domain|address|email)|one letter (off|different)/i) },
  { id: "email_anomaly", polarity: "risk", stage: "vetting", label: { en: "Mailbox behaving oddly or hacked", zh: "邮箱异常或被盗" }, hint: "Bounced messages, a mailbox known to be hacked, phishing attachments or login prompts.",
    patterns: r(/邮件(被)?退回|邮箱(被)?(盗|黑|攻破|破解|入侵)|钓鱼(邮件|链接)|输入(邮箱)?(账号)?密码|木马|黑客/, /(email|mailbox) (was |has been )?(hacked|compromised)|bounced|phishing/i) },
  { id: "fee_upfront", polarity: "risk", stage: "vetting", label: { en: "Buyer asks the seller to pay a fee", zh: "要求卖方先付费用" }, hint: "Any notary, registration, tender, legal, customs-clearing or 'guarantee' fee the seller is asked to pay to win or complete the order.",
    patterns: r(/公证费|保证金|手续费|认证费|注册费|律师费|立项|标书费|打点海关|给钱.{0,6}(打点|清关)|高关税|签证(邀请)?费|(先|帮|替)(他|她|客户|买家)?(付|垫付|承担|出).{0,10}(机票|酒店|住宿|签证|差旅)/, /notar(y|isation|ization) fee|registration fee|legal fee|processing fee|bid bond|tender fee|clearance fee|(pay|cover|bear) (for )?(his|her|their|the buyer'?s) (hotel|visa|flight|ticket|travel)/i) },
  { id: "advance_for_visitor", polarity: "risk", stage: "vetting", label: { en: "Visiting 'buyer' needs money advanced", zh: "来访客户要求垫付费用" }, hint: "A buyer travelling to visit asks the seller to pay hotel, flights, shopping or lend money.",
    patterns: r(/垫付|帮(她|他|我)(先)?付|(银行)?卡刷不了|借(钱|款)|先帮.{0,6}付(酒店|机票)/, /(pay|cover|advance) .{0,20}(hotel|flight|ticket)|lend (me|us)|card (is )?not working/i) },
  { id: "visit_staging", polarity: "risk", stage: "vetting", label: { en: "Visit announced with travel 'proof'", zh: "宣称来访并发来行程证明" }, hint: "A buyer says they are coming to visit or inspect and sends itineraries, tickets, airport videos or selfies as proof.",
    patterns: r(/(行程单|机票截图|航班截图|机场视频|落地视频|登机|商旅卡).{0,20}(发|拍|视频|截图|照片)?|(发|拍)(来|了)?.{0,6}(行程单|机场视频|机票)/, /(flight|travel) (itinerary|ticket|booking)|boarding pass|(at|from) the airport/i) },
  { id: "invitation_letter", polarity: "risk", stage: "vetting", label: { en: "Asks for a visa invitation letter", zh: "索要签证邀请函" }, hint: "Buyer asks the seller to issue an invitation or guarantee letter for a visa.",
    patterns: r(/邀请函|担保函.{0,10}(签证|来华)|办(理)?.{0,4}签证/, /invitation letter|visa (invitation|support)/i) },
  // Samples
  { id: "free_samples", polarity: "risk", stage: "sample", label: { en: "Wants free samples", zh: "要求免费样品" }, hint: "Buyer asks for samples without paying for them.",
    patterns: r(/免费(寄|提供|的)?样品|样品免费|不(愿|肯|想)(付|出)样品费|没办法付样品费/, /free samples?|samples? free of charge|complimentary samples?/i) },
  { id: "sample_freight_seller", polarity: "risk", stage: "sample", label: { en: "Wants the seller to pay sample freight", zh: "样品运费也要卖方承担" }, hint: "Buyer will not pay courier freight for samples, or has no courier account.",
    patterns: r(/运费(也)?(由)?(我们|卖方|你们|我司)(来)?(承担|出|付)|什么都不愿意付|免费运费|不(愿|肯)(付|出)运费|拒付运费/, /freight (prepaid|paid) by (you|seller|supplier)|(you|seller) (pay|bear|cover)s? (the )?(freight|shipping|courier)/i) },
  // Money coming in
  { id: "overpay_refund", polarity: "risk", stage: "payment", label: { en: "Overpays and asks for the difference back", zh: "多付款并要求退回差额" }, hint: "Buyer sends or claims to send more than is due and asks the seller to return or forward the surplus.",
    patterns: r(/多(付|打|汇)(了|一笔)?|退(回|还)(多余|差额|多出)|将多(出|余)的.{0,8}转(回|给)|付错了/, /overpa(y|id|yment)|refund the (difference|excess|balance)|sent (too much|extra)/i) },
  { id: "slip_before_funds", polarity: "risk", stage: "payment", label: { en: "Payment slip shown, money not in the account", zh: "只有水单或截图，款未到账" }, hint: "Buyer relies on a bank slip, screenshot or 'transfer failed, being fixed' while the funds have not actually arrived.",
    patterns: r(/假水单|伪造.{0,6}(水单|凭证|转账)|(水单|截图|凭证).{0,40}(未|没|尚未|并没有|根本没有)(到账|收到)|(到账|收到).{0,10}(截图|水单)|转账(成功)?(的)?截图|户名有误|账号不对|撤(回|汇)|召回|(水单|截图|swift|SWIFT|MT ?103).{0,80}(款|钱)(还|尚)?(没|未)(到账|到|收到)/, /fake (bank )?slip|(slip|screenshot|swift|mt ?103|receipt).{0,200}(not (yet )?(arrived|received|credited)|(has|have)n'?t (yet )?(been )?(arrived|received|credited))|recall(ed)? the (payment|transfer)/i) },
  { id: "cheque_payment", polarity: "risk", stage: "payment", label: { en: "Pays by cheque or draft", zh: "用支票或汇票付款" }, hint: "Payment offered by cheque or bank draft.",
    patterns: r(/支票|汇票(?!.{0,4}承兑)/, /\bcheque\b|\bcheck payment\b|bank draft|cashier'?s check/i) },
  { id: "third_party_payer", polarity: "risk", stage: "payment", label: { en: "Someone else will pay for the buyer", zh: "第三方代付货款" }, hint: "Payment will come from a different company, person, country or a money changer rather than the buyer itself.",
    patterns: r(/第三方(代付|付款|汇款|国家汇款)|代付|换汇|别的(公司|账户)(付|打)款|朋友(帮|代)付|(让|由|找)(他|她|他们|我)?(的)?.{0,8}(朋友|亲戚|合作伙伴|兄弟|表哥).{0,12}(付|转|打|汇)|用回.{0,6}账户|换了一个.{0,8}账户名/, /third[- ]party pay(ment|er)?|(paid|pay|payment) (will come )?(from|by|through) (a|our|another|my) (partner|agent|friend|sister|third)|(our|my|a|his|their) (partner|friend|agent|sister company|relative|cousin|brother)( company)?( in [A-Z][a-z]+( [A-Z][a-z]+)?)? (will )?(pay|send|transfer|remit)/i) },
  { id: "rmb_private_account", polarity: "risk", stage: "payment", label: { en: "RMB paid to a personal account", zh: "人民币付到个人账户" }, hint: "Buyer wants to pay in RMB into a personal bank card, or the seller receives RMB from individuals inside China.",
    patterns: r(/(付|收|打)人民币|人民币货款|个人(银行)?卡(来)?收|(转|打|付|汇)(到|进|给|入).{0,10}(个人(银行)?卡|私人(银行)?卡)|对私(的)?(账号|账户)|私(人)?账(户|号)?|国内个人银行卡/, /RMB .{0,20}(personal|private) account|pay in RMB/i) },
  { id: "multiple_payers", polarity: "risk", stage: "payment", label: { en: "Instalments from different names", zh: "分多笔、不同户名付款" }, hint: "The order is paid in several transfers from different account names.",
    patterns: r(/换了一个.{0,10}(账户|户名)|不同(的)?(户名|账户|名字).{0,6}(付|转|打)|(张三|李四)/, /from different (accounts|names)|several (payers|accounts)/i) },
  { id: "collect_and_forward", polarity: "risk", stage: "payment", label: { en: "Asks the seller to pass money on", zh: "要求代收代付" }, hint: "Buyer asks the seller to receive money and forward it to another supplier, person or account, often for a commission.",
    patterns: r(/代收(代付)?|帮(忙|他)?(转|付)(下)?(给|一下)|转(给|到)(他的|国内|另一个|对方指定)?.{0,6}(供应商|同学|朋友|账户)|帮.{0,10}供应商付|帮忙转款/, /forward (the )?(money|payment|funds)|pay (it )?(on )?to (his|their|another|our other) supplier|collect (payment )?on (his|their) behalf/i) },
  { id: "account_change", polarity: "risk", stage: "payment", label: { en: "Bank account changed by email", zh: "邮件通知更改收款账户" }, hint: "A message says the receiving bank account has changed or asks to pay a new, different or private account.",
    patterns: r(/(收款)?(账户|帐号|账号|银行)(信息)?.{0,8}(变更|更改|换了|改了|变了|篡改|已?更新)|(更改|变更|换)(了)?.{0,6}(收款)?(账户|帐号|账号|银行)|新(的)?(收款)?(账户|账号)|付(到|对)私/, /bank (account|details) (has |have )?(been )?(changed|updated)|new (bank )?account|(use|pay to) (the|our) (new|following|other|different) account/i) },
  { id: "delivery_address_mismatch", polarity: "risk", stage: "sample", label: { en: "Ship to an address not on the payment", zh: "发货地址与付款记录不符" }, hint: "Buyer pays through a platform or PayPal but wants goods sent to a different address, such as a forwarder's warehouse.",
    patterns: r(/寄(到|往).{0,14}(货代|仓库)|发到.{0,10}(另一个|其他)地址/, /ship (it )?to (our|a|the) (forwarder|agent|warehouse)|different (shipping|delivery) address/i) },
  // Terms
  { id: "open_account", polarity: "risk", stage: "terms", label: { en: "Payment on credit after delivery", zh: "赊销、账期" }, hint: "Open account or any term where most of the price is due a set number of days after shipment or arrival.",
    patterns: r(/\bO\/?A\s?\d*|赊销|放账|账期|月结|(货)?(到|抵)港(之)?后.{0,3}[\d一二三两]+.{0,2}(天|个月|月)内?.{0,4}(付|结)清?|\d+ ?天(远期|账期)|D\/P ?\d+ ?days|D\/A ?\d+ ?(天|days)/i, /open account|net ?\d{2,3}|\d{2,3} days (after|from) (B\/?L|shipment|delivery|invoice|arrival|sight)/i) },
  { id: "terms_loosened", polarity: "risk", stage: "terms", label: { en: "Buyer asks for easier terms than before", zh: "要求比以往更宽松的付款条件" }, hint: "Compared with earlier orders or the agreed terms, the buyer now wants a lower deposit, later payment or credit, often citing cash flow.",
    patterns: r(/(改成|变成|继而|这次).{0,24}(账期|到港后|货到|晚点付|月内付清)|资金周转|能不能给.{0,6}账期|(给与|给予).{0,6}账期|只(付|收)(了)?10%/, /cash[- ]?flow (problem|issue|is tight)|can you (give|offer) (us )?(credit|\d+ days)|extend(ed)? (the )?(payment|terms)/i) },
  { id: "low_deposit", polarity: "risk", stage: "terms", label: { en: "Deposit of 20% or less", zh: "定金不超过20%" }, hint: "Deposit is 20% or lower, or production starts with no deposit received.",
    patterns: r(/(10|15|20) ?%.{0,6}(定金|订金|预付|T\/T)|(定金|订金|预付款?)(只有|才)?.{0,3}(10|15|20) ?%|(0|零)预付|无定金|没(多)?(收|要)定金|连定金都没/, /(10|15|20) ?% (deposit|advance|down ?payment)|no (deposit|advance)/i) },
  { id: "balance_against_copy", polarity: "risk", stage: "terms", label: { en: "Balance against a copy of the bill of lading", zh: "尾款见提单副本" }, hint: "Balance payable when the buyer receives a copy or scan of the bill of lading.",
    patterns: r(/见(海运|空运)?提单(副本|复印件|草本|copy)|凭提单(副本|复印件)|提单副本.{0,8}(付|结清|催收)|见提单付尾款/i, /(against|upon|after) (the )?(copy|scan) of (the )?B\/?L|B\/?L copy/i) },
  { id: "balance_after_arrival", polarity: "risk", stage: "terms", label: { en: "Balance due after the goods arrive", zh: "尾款货到后支付" }, hint: "Any part of the price is payable after arrival, pickup, receipt or the buyer's own inspection.",
    patterns: r(/货到(付|后)|(货)?(抵|到)港(之)?后.{0,12}(付|结)|提货(验收)?后.{0,12}(付|支付)|收(到)?货后.{0,10}(付|拒付)|验收后.{0,6}付|货到付\d+%/, /balance (after|upon|on) (arrival|receipt|receiving|inspection|delivery)|pay(ment)? after (we|I) (receive|inspect|check)/i) },
  { id: "dp_da", polarity: "risk", stage: "terms", label: { en: "Documentary collection (D/P or D/A)", zh: "托收（D/P、D/A）" }, hint: "Payment by documents against payment or acceptance through banks.",
    patterns: r(/D\/P|D\/A|付款交单|承兑交单|托收/i, /documents against (payment|acceptance)|documentary collection/i) },
  { id: "lc_soft_clause", polarity: "risk", stage: "terms", label: { en: "Letter of credit needs a document only the buyer can give", zh: "信用证软条款（需买方签字或确认）" }, hint: "A credit clause makes payment depend on something the buyer controls: buyer-signed inspection or acceptance certificate, buyer approval to ship, port to be advised later, credit effective later.",
    patterns: r(/软条款|客检证|(买方|买家|申请人|开证申请人)(授权)?代表.{0,10}(签字|签发|签署|出具|检验合格)|(买方|申请人)(出具|签发|签署).{0,8}(证明|证书|确认函)|验收证明|收货证明|买方指定(机构|人)/, /signed by .{0,40}(buyer|applicant)|issued by (the )?(buyer|applicant)|(buyer|applicant)'?s? (written )?(approval|confirmation)|to be advised by (the )?buyer|soft clause/i) },
  { id: "lc_discrepancy_risk", polarity: "risk", stage: "payment", label: { en: "Documents may not match the credit exactly", zh: "单证不符点风险" }, hint: "The bank has raised or may raise a discrepancy between documents and the credit.",
    patterns: r(/不符点|单证不符|单单不符|货物描述.{0,10}(多了|不一致)/, /discrepanc(y|ies)|documents? (do|does) not comply/i) },
  { id: "lc_usance", polarity: "risk", stage: "terms", label: { en: "Deferred-payment letter of credit", zh: "远期信用证" }, hint: "Letter of credit payable 60, 90 or more days after sight.",
    patterns: r(/远期信用证|\d+ ?天远期/, /usance|deferred payment (L\/?C|credit)|\d+ days after sight/i) },
  { id: "lc_weak_bank", polarity: "risk", stage: "terms", label: { en: "Issuing bank is small or unknown", zh: "开证行资信不明" }, hint: "The credit is issued by a small, unrated or unfamiliar bank and is not confirmed.",
    patterns: r(/小银行|银行资信不佳|开证行.{0,12}(不知名|资信|倒闭)|未(经)?保兑/, /(small|local|unknown|unrated) (issuing )?bank|unconfirmed (L\/?C|credit)/i) },
  { id: "no_contract", polarity: "risk", stage: "terms", label: { en: "No signed sales contract", zh: "没有签订销售合同" }, hint: "The deal runs on a PI, emails or chat only.",
    patterns: r(/没有?签(订)?(销售)?合同|无合同/, /no (signed )?(sales )?contract|without a contract/i) },
  { id: "custom_goods", polarity: "risk", stage: "production", label: { en: "Custom goods that cannot be resold", zh: "定制品，无法转卖" }, hint: "Goods are made to the buyer's design, mould, brand or sizing.",
    patterns: r(/定制|开模|独家|特殊规格/, /\bcustom(i[sz]ed)?[- ](made|goods|mould|mold|design|order|product)s?\b|\bbespoke\b|\bprivate mou?ld\b/i) },
  // Cargo
  { id: "nominated_forwarder", polarity: "risk", stage: "shipping", label: { en: "Buyer names the freight forwarder", zh: "客户指定货代" }, hint: "The buyer chooses the forwarder that will carry the goods (typical under FOB).",
    patterns: r(/指定(的)?(一家)?.{0,6}货代|客户(的|找的|指定的)货代|买(方|家)指示.{0,6}货代/, /(nominated|appointed|designated) (freight )?forwarder|(our|my|buyer'?s) (own )?(freight )?(forwarder|shipping agent)/i) },
  { id: "house_bl", polarity: "risk", stage: "shipping", label: { en: "Forwarder's own bill, not the carrier's", zh: "货代单而非船东单" }, hint: "The bill of lading is issued by a forwarder or NVOCC (house bill, FCR), not the shipping line.",
    patterns: r(/货代(提)?单|无船承运人提单|\bHBL\b|\bFCR\b|提单签发人为/, /house (B\/?L|bill)|forwarder'?s (B\/?L|bill)|NVOCC bill/i) },
  { id: "telex_early", polarity: "risk", stage: "shipping", label: { en: "Release requested before the balance is paid", zh: "尾款未到就要求电放或放单" }, hint: "Buyer asks for telex release, surrender, originals or release of cargo before paying in full.",
    patterns: r(/电放|先放(货|单)|提前(电放|放单|寄单)|先(寄|发)(正本)?提单|催放|先给提单/, /telex release|surrender(ed)? (B\/?L|bill)|release (the )?(original )?(cargo|goods|B\/?L|bills?( of lading)?) (first|before|today|now|immediately|urgently|asap)|express release/i) },
  { id: "straight_bl", polarity: "risk", stage: "shipping", label: { en: "Non-negotiable transport document", zh: "记名提单、海运单或空运单" }, hint: "Straight bill, sea waybill or air waybill: the named consignee can collect without presenting it.",
    patterns: r(/记名提单|海运单|空运(提)?单/, /straight (B\/?L|bill)|sea ?waybill|air ?waybill|\bAWB\b/i) },
  { id: "balance_overdue", polarity: "risk", stage: "payment", label: { en: "Balance already late", zh: "尾款已经拖欠" }, hint: "The agreed payment date has passed and the buyer has not paid.",
    patterns: r(/(尾款|余款|货款).{0,10}(迟迟|一直|拖|没|未|不)(不)?(付|到|支付|见)|拖欠|逾期|未(能)?按(期|约定)(支付|付款)|没(有)?收到(货款|付款)|推迟支付|付款.{0,4}越来越(不准时|慢)|三催四请/, /overdue|still (unpaid|not paid)|have ?n[o']t (paid|received (the )?payment)|past due/i) },
  { id: "buyer_silent", polarity: "risk", stage: "payment", label: { en: "Buyer has stopped answering", zh: "客户失联" }, hint: "Buyer no longer replies or cannot be reached.",
    patterns: r(/失联|不回复|联系不上|已读不回|玩消失|电话(开始)?不接|人找不到|故意躲避/, /stopped (replying|responding)|no (reply|response)|cannot reach|disappeared/i) },
  { id: "goods_at_port_unpaid", polarity: "risk", stage: "arrival", label: { en: "Cargo at destination, charges running", zh: "货已到港，费用在累积" }, hint: "Goods have arrived unpaid and storage, demurrage or detention is accruing.",
    patterns: r(/滞(港|箱|期)费|堆存费|在目的港放着|拒绝赎单|(迟迟)?不(来)?(清关)?提货|货(物)?(已经?)?到港.{0,24}(不付|未付|没付|拖|催|卸货)/, /demurrage|detention|storage (fee|charge)s?|sitting at (the )?port/i) },
  { id: "quality_claim", polarity: "risk", stage: "arrival", label: { en: "Quality complaint after receipt", zh: "收货后提出质量异议" }, hint: "After the goods arrive the buyer alleges defects or mismatch with the sample.",
    patterns: r(/质量(问题|异议|有问题|不合格)|产品不达标|跟样品差|材料不合格|有瑕疵|品相/, /quality (issue|problem|claim|complaint)|defect(ive|s)?|not as (the )?sample/i) },
  { id: "discount_demand", polarity: "risk", stage: "arrival", label: { en: "Demands a discount to pay", zh: "要求降价才付款" }, hint: "Buyer makes payment or collection conditional on a price cut or deduction.",
    patterns: r(/降价|打(五|六|七|八|\d)?折|压价|折扣|扣(掉)?\d|亏本(转卖|打折)|甩卖|最多只能按/, /(ask|request|demand|want|need|insist)(s|ed|ing)? .{0,24}(discount|price reduction|lower price)|reduce the price|deduct/i) },
  { id: "market_excuse", polarity: "risk", stage: "payment", label: { en: "Blames the market, currency or politics", zh: "以行情、外汇或局势为由" }, hint: "Buyer explains non-payment or cancellation by market conditions, currency shortage, policy or political events.",
    patterns: r(/行情|市场(不好|计划|价格|动荡)|资金(紧张|短缺|链)|外汇(短缺|管制|拿不出)|美元荒|时局|局势|国家的.{0,6}政策|没钱支付/, /market (price|situation|has dropped)|no (dollars|foreign exchange)|currency (shortage|devaluation)|the situation/i) },
  // Compliance
  { id: "under_invoice", polarity: "risk", stage: "shipping", label: { en: "Declared value lower than the real one", zh: "低报货值" }, hint: "Anyone proposes declaring a lower value or a different product to customs.",
    patterns: r(/低报|灰清|报低|少报|低申报|(把)?货值报/, /under[- ]?(invoic|declar|valu)|lower (the )?(invoice|declared) value|on the (commercial )?invoice instead of|instead of the real (value|amount|price)|save on (customs )?(duty|duties|tax)/i) },
  { id: "borrowed_exporter", polarity: "risk", stage: "shipping", label: { en: "Exporting under someone else's name", zh: "借用他人抬头出口" }, hint: "The seller ships under a bought or borrowed exporter name, or through an agent company it does not control.",
    patterns: r(/买单(出口|报关|抬头)|借抬头|用代理公司的名义|没有自己的公司/, /borrowed export(er)? (name|licen[sc]e)/i) },
  { id: "brand_logo", polarity: "risk", stage: "production", label: { en: "Asked to apply someone else's brand", zh: "要求印制他人品牌" }, hint: "Buyer wants a famous brand's logo or a copy of a branded product, with no authorisation shown.",
    patterns: r(/仿牌|高仿|假冒|仿.{0,4}(UGG|LV|古驰|香奈儿|卡地亚)|印.{0,10}(logo|LOGO|商标).{0,10}(大牌|名牌)/, /replica|counterfeit|(nike|adidas|gucci|chanel|dior|cartier|ugg|disney) logo/i) },
  { id: "disguise_destination", polarity: "risk", stage: "shipping", label: { en: "Real destination hidden from the paperwork", zh: "单据上隐瞒真实目的国" }, hint: "Documents or payment are routed so the real destination or end user does not appear.",
    patterns: r(/单据不能出现|目的国.{0,8}(写|填).{0,8}(哈萨克|其他)|通过第三方国家汇款|不能出现.{0,4}字样|转口/, /via (a )?third country|do not (show|mention) (the )?(destination|country)|re-?export/i) },
  // Derived from parsed fields, not from wording
  { id: "no_obl_destination", polarity: "risk", stage: "arrival", label: { en: "Destination where cargo is released without the original bill", zh: "目的国可无正本提单放货" }, hint: "Derived from the destination country." },
  { id: "return_consent_destination", polarity: "risk", stage: "arrival", label: { en: "Destination where returning cargo needs the buyer's consent", zh: "目的国退运须原收货人同意" }, hint: "Derived from the destination country." },
  { id: "sanctions_destination", polarity: "risk", stage: "payment", label: { en: "Sanctions-sensitive destination", zh: "受制裁或敏感目的国" }, hint: "Derived from the destination country." },
  { id: "fx_risk_destination", polarity: "risk", stage: "payment", label: { en: "Destination short of foreign currency", zh: "目的国外汇短缺" }, hint: "Derived from the destination country." },
  { id: "battery_no_docs", polarity: "risk", stage: "shipping", label: { en: "Battery product, no transport documents mentioned", zh: "带电产品，未提运输鉴定文件" }, hint: "Derived: the product contains a lithium battery and the papers mention no UN38.3 or MSDS." },
  { id: "cert_not_mentioned", polarity: "risk", stage: "shipping", label: { en: "Destination needs a product certificate, none mentioned", zh: "目的国需认证，未见提及" }, hint: "Derived: electronics to a market with mandatory conformity certification and no certificate mentioned." },

  // Safe signals
  { id: "deposit_30", polarity: "safe", stage: "terms", label: { en: "Deposit of 30% or more", zh: "定金不低于30%" }, hint: "Deposit received or agreed at 30% or above.",
    patterns: r(/(30|40|50) ?%.{0,8}(定金|订金|预付|T\/T)|(定金|订金|预付款?).{0,4}(30|40|50) ?%|三七开/, /(30|40|50) ?% (deposit|advance|down ?payment|T\/T)/i) },
  { id: "full_before_shipment", polarity: "safe", stage: "terms", label: { en: "Paid in full before shipment", zh: "发货前付清" }, hint: "Balance is payable, or was paid, before the goods ship.",
    patterns: r(/发货前(付清|结清|收齐|T\/T支付)|装柜前付清|款到发货|全款(预付)?|100 ?% ?(T\/T)?预付|尾款.{0,6}(打齐|到账)(了)?再发货/, /balance before (shipment|loading)|100% (T\/T )?(in advance|prepayment)|paid in full before/i) },
  { id: "credit_insurance", polarity: "safe", stage: "terms", label: { en: "Export credit insurance in place", zh: "已投保出口信用保险" }, hint: "The receivable is covered by Sinosure or another credit insurer.",
    patterns: r(/中信保|中国信保|信用保险|出口信用险|投了.{0,4}保险|买了保险|信保/, /sinosure|credit insurance/i) },
  { id: "to_order_bl", polarity: "safe", stage: "shipping", label: { en: "Bill of lading made out 'to order'", zh: "指示提单（TO ORDER）" }, hint: "Negotiable bill consigned to order, so cargo cannot be collected without it.",
    patterns: r(/指示提单|TO ORDER/i, /\bto order\b/i) },
  { id: "carrier_bl", polarity: "safe", stage: "shipping", label: { en: "Carrier's own bill of lading", zh: "船东单" }, hint: "Bill issued by the shipping line itself.",
    patterns: r(/船东(提)?单|船公司(正本)?提单|\bMBL\b/, /master (B\/?L|bill)|carrier'?s (own )?(B\/?L|bill)/i) },
  { id: "originals_held", polarity: "safe", stage: "shipping", label: { en: "Seller still holds the original bills", zh: "正本提单仍在卖方手中" }, hint: "All originals are with the seller. Not protective where cargo is released without them.",
    patterns: r(/正本提单(还|一直|仍)?.{0,6}(在|压在|攥在).{0,8}(手|抽屉|货主|我)|提单(还|一直)在(我|自己|客户单位)手/, /originals? (are |is )?(still )?(with|held by) (us|the seller)/i) },
  { id: "third_party_inspection", polarity: "safe", stage: "production", label: { en: "Independent pre-shipment inspection", zh: "第三方装运前检验" }, hint: "SGS, BV or similar inspection agreed as the quality evidence.",
    patterns: r(/\bSGS\b|\bBV\b|第三方(机构)?(检验|验货)/, /third[- ]party inspection|pre[- ]shipment inspection/i) },
  { id: "lc_confirmed", polarity: "safe", stage: "terms", label: { en: "Confirmed letter of credit", zh: "保兑信用证" }, hint: "The credit is confirmed by a second, reputable bank.",
    patterns: r(/保兑(信用证|行)?/, /confirmed (irrevocable )?(L\/?C|letter of credit)/i) },
  { id: "verified_buyer", polarity: "safe", stage: "vetting", label: { en: "Buyer independently verified", zh: "已独立核实买方" }, hint: "Credit report, registry check, video call or visit confirms the buyer.",
    patterns: r(/资信报告|信用报告|背调|(查|核实)(了|过).{0,10}(公司|背景|资信|注册)|实地(拜访|考察)|全球查/, /credit report|company registry|video call (done|held)|verified (the )?(buyer|company)/i) },
  { id: "second_channel_confirm", polarity: "safe", stage: "payment", label: { en: "Bank details confirmed by phone", zh: "收款账户经电话或第二渠道确认" }, hint: "Any change of account was confirmed on a second, previously known channel.",
    patterns: r(/电话(直接)?(沟通)?(确认|核实)|双线(提供|确认)|第二渠道/, /(called|phoned) (to )?(confirm|verify)|confirmed by phone/i) },
  { id: "signed_contract", polarity: "safe", stage: "terms", label: { en: "Signed contract with an objection deadline", zh: "已签合同并约定异议期限" }, hint: "A signed contract sets how and when the buyer must raise objections.",
    patterns: r(/逾期未提出异议的视为|书面提出异议|签(订|了)(了)?(销售)?合同.{0,20}约定/, /signed (sales )?contract/i) },
  { id: "battery_docs_ready", polarity: "safe", stage: "shipping", label: { en: "Battery transport documents ready", zh: "电池运输文件齐全" }, hint: "UN38.3 test summary, MSDS or dangerous-goods documents are available.",
    patterns: r(/UN ?38\.3|MSDS|危包证|运输鉴定/i) },
  { id: "cert_ready", polarity: "safe", stage: "shipping", label: { en: "Destination certificate in hand", zh: "目的国认证已办" }, hint: "The certificate the destination requires is already issued.",
    patterns: r(/(SABER|SASO|ECAS|EQM|TDRA|G-?Mark|CE|FCC|RoHS).{0,24}(证书|认证|已办|齐全|certificate|certified|approved|ready)|认证(齐全|已办)/i) },
];

export const SIGNAL_BY_ID: Record<string, SignalDef> = Object.fromEntries(SIGNALS.map((s) => [s.id, s]));
export const RISK_IDS = SIGNALS.filter((s) => s.polarity === "risk").map((s) => s.id);
export const SAFE_IDS = SIGNALS.filter((s) => s.polarity === "safe").map((s) => s.id);

const m = (id: string, en: string, zh: string, clause: string, pushback: string, capEn: string, capZh: string): Mitigation => ({
  id, action: { en, zh }, clause, pushback, captain: { en: capEn, zh: capZh },
});

export const REEFS: ReefDef[] = [
  { id: "fake_buyer", name: { en: "Fake buyer", zh: "假买家" }, how: { en: "A stranger with a large order turns out to want fees, loans or an invitation letter, not goods.", zh: "陌生人抛出大单，真正要的是费用、借款或邀请函，而不是货。" },
    wreckStage: "vetting", steerStage: "inquiry", hallmarks: ["fee_upfront", "advance_for_visitor", "invitation_letter", "visit_staging"], defusedBy: ["verified_buyer"],
    mitigations: [
      m("verify_first", "Verify the company before quoting or sampling", "报价打样前先核实公司", "Before we proceed, please send your trade licence and a company landline. We will also order a credit report, which is our standard step for new accounts.", "We are a big company, we do not have time for this. Other suppliers did not ask.", "Real purchasing departments are used to onboarding checks. Impatience at a five-minute request is information.", "正规采购部门对供应商准入核查习以为常；连五分钟的要求都不耐烦，本身就是信息。"),
      m("no_fees", "Pay no fee, advance or travel cost for the buyer", "不为买方支付任何费用或垫款", "Our policy is that each party bears its own costs. We cannot pay notary, registration, travel or clearance costs on a buyer's behalf.", "It is only a small amount compared with the order. You will lose the contract.", "The order does not exist; the small amount is the whole point of it.", "订单并不存在，那笔“小钱”才是全部目的。"),
    ] },
  { id: "sample_harvest", name: { en: "Sample harvesting", zh: "骗样品" }, how: { en: "Many free samples, freight on the seller, and no order afterwards.", zh: "要很多免费样品、运费也让卖方出，之后没有订单。" },
    wreckStage: "sample", steerStage: "sample", hallmarks: [], defusedBy: ["verified_buyer"],
    mitigations: [
      m("sample_paid", "Charge for samples, refundable against the first order", "样品收费，首单返还", "Samples are charged at cost and the amount is deducted from your first order. Freight is on your courier account.", "Other suppliers send free samples. If you trust us you will send them.", "A buyer who will not put up thirty dollars of freight rarely places an order. The fee is a filter, not revenue.", "连三十美金运费都不愿出的客户很少会下单；收费是筛选，不是为了赚钱。"),
    ] },
  { id: "fake_payment", name: { en: "Payment that is not real", zh: "假付款" }, how: { en: "A slip, screenshot, cheque or reversible payment is used to get goods, documents or a refund.", zh: "用水单、截图、支票或可撤回的付款，换取货物、提单或退款。" },
    wreckStage: "payment", steerStage: "payment", hallmarks: ["overpay_refund", "slip_before_funds", "delivery_address_mismatch", "cheque_payment"], defusedBy: [],
    mitigations: [
      m("funds_cleared", "Act only on cleared funds confirmed by your bank", "只认银行确认的到账", "We release goods and documents once our bank confirms cleared funds in our account. A transfer slip is not sufficient.", "I already sent you the bank slip. Why do you not trust us?", "A slip costs nothing to make. Asking the bank is not distrust, and a real payer knows that.", "水单的制作成本为零；向银行确认不是不信任，真正付了款的人明白这一点。"),
      m("no_refund_out", "Never refund or forward a surplus", "不退、不转任何多付款", "Any overpayment will be credited against future orders or returned to the same account by our bank after funds clear.", "Please send the extra to our other account today, it is urgent.", "Urgency plus a different account is the whole mechanism of the overpayment trick.", "“很急”加“换个账户”，就是多付退款骗局的全部机关。"),
    ] },
  { id: "tainted_funds", name: { en: "Tainted funds", zh: "涉案资金冻卡" }, how: { en: "Payment arrives from third parties or in RMB to a personal card; the money is someone else's fraud proceeds and the account is frozen.", zh: "货款由第三方或以人民币付到个人卡，钱是别人的涉案资金，账户随后被冻结。" },
    wreckStage: "payment", steerStage: "terms", hallmarks: ["collect_and_forward", "rmb_private_account", "third_party_payer"], defusedBy: [],
    mitigations: [
      m("buyer_pays", "Accept payment only from the buyer's own company account", "只接受买方公司本名账户付款", "Payment must come from an account in the buyer's company name, in the contract currency, to our company account. We cannot accept third-party or personal transfers.", "Our partner will pay for us, it is normal in our country. It is the same money.", "It is not the same money: it carries the payer's history. If the bank freezes it, the loss and the police inquiry are yours.", "那不是同一笔钱，它带着付款人的来历；一旦被冻，损失和协查都落在你身上。"),
      m("no_passing", "Refuse to receive and pass on money for anyone", "拒绝一切代收代付", "We are unable to receive funds on behalf of others or make payments to third parties.", "Just help us once, we will pay you a commission.", "A commission for moving money is the price of your bank account.", "帮忙过账的佣金，买的是你的银行账户。"),
    ] },
  { id: "payment_diversion", name: { en: "Payment diverted by email", zh: "邮件改账户" }, how: { en: "Someone inside the email thread changes the bank details, and the payment goes to them.", zh: "有人潜伏在邮件往来中更改收款账户，货款被转走。" },
    wreckStage: "payment", steerStage: "terms", hallmarks: ["account_change", "lookalike_email"], defusedBy: ["second_channel_confirm"],
    mitigations: [
      m("lock_account", "Fix the bank account in the contract and confirm changes by phone", "合同锁定收款账户，变更须电话确认", "Our bank details are fixed in this contract and will not change by email. If you ever receive different details, call us on the number in the contract before paying.", "We received your email with the new account and already arranged payment.", "Stop and phone. If money has gone, both banks and the police need to hear within hours, not days.", "立刻停下来打电话；如果钱已汇出，要在几小时内而不是几天内通知双方银行并报警。"),
    ] },
  { id: "lc_refusal", name: { en: "Letter of credit refused", zh: "信用证拒付" }, how: { en: "The bank refuses to pay because a document is missing or differs, often one only the buyer could supply.", zh: "银行以缺少单据或单证不符为由拒付，所缺的往往是只有买方才能出具的单据。" },
    wreckStage: "payment", steerStage: "terms", hallmarks: ["lc_soft_clause"], defusedBy: ["lc_confirmed", "third_party_inspection"],
    mitigations: [
      m("amend_lc", "Have buyer-controlled clauses amended before production", "排产前改掉由买方控制的条款", "Please amend the credit: replace the certificate signed by the applicant with an inspection certificate issued by SGS or BV. We will start production when the amendment is advised.", "This is our standard clause, the bank will not change it. Do not worry, we will sign.", "If he intends to sign, the amendment costs him nothing. A refusal to amend tells you who will control payment.", "他若真打算签字，改证对他毫无损失；拒绝改证说明付款权将握在谁手里。"),
      m("docs_exact", "Word every document exactly as the credit does", "所有单据措辞与信用证完全一致", "We will send draft documents for your confirmation before shipment so that descriptions match the credit word for word.", "Small differences are no problem, the bank always accepts.", "Banks pay on documents, not goods. Three extra words were enough for a refusal in one Shenzhen case.", "银行只认单据不认货物；深圳一个案例里，多三个字就足以拒付。"),
    ] },
  { id: "open_account_default", name: { en: "Credit terms not honoured", zh: "账期违约" }, how: { en: "Goods are delivered on credit and the balance never comes, often from a customer who paid well before.", zh: "赊销发货后尾款收不回，违约的常常是以前付款良好的客户。" },
    wreckStage: "payment", steerStage: "terms", hallmarks: ["bait_small_orders", "open_account", "terms_loosened"], defusedBy: ["credit_insurance", "full_before_shipment"],
    mitigations: [
      m("insure_credit", "Insure the receivable before giving credit", "放账前先投保信用保险", "We can offer the requested terms subject to approval of a credit limit on your company by our export credit insurer.", "We have worked together for years. Insurance means you do not trust us.", "Old customers account for many of the defaults in the case base. Insurance is about the buyer's cash flow, not his character.", "案例库里很多违约都来自老客户；保险针对的是对方的现金流，而不是人品。"),
      m("step_credit", "Raise the deposit as the order grows; do not relax it", "订单变大时提高预付，而不是放宽", "For this larger order we propose 50% deposit and the balance before shipment; we can review terms after it is completed.", "This order is bigger, so we need easier terms. Cash flow is tight this quarter.", "A buyer whose cash is tight is asking you to finance him. That is the moment exposure should shrink.", "对方资金紧张时要求放宽，是在让你为他融资；这正是应该收紧敞口的时候。"),
    ] },
  { id: "release_without_payment", name: { en: "Cargo released without payment", zh: "无单放货" }, how: { en: "The buyer collects the goods without paying: through his forwarder, an early telex release, or a destination where the original bill is not needed.", zh: "买方未付款就提走了货：通过其指定货代、过早电放，或目的港本就不需要正本提单。" },
    wreckStage: "arrival", steerStage: "terms", hallmarks: ["no_obl_destination", "telex_early"], defusedBy: ["full_before_shipment", "credit_insurance", "to_order_bl"],
    mitigations: [
      m("balance_before_arrival", "Collect the balance before shipment, not against a bill copy", "尾款发货前收齐，不做见提单副本", "Given the routing, the balance is payable before loading. We will send loading photos and the draft bill for your confirmation.", "Balance against B/L copy is standard everywhere. You still hold the originals.", "Originals did not stop delivery in the Brazil cases, nor where the buyer's forwarder controlled the cargo. Ask who can physically stop the goods.", "在巴西的几个案例里、以及货代听命于买方时，正本提单都没能拦住货；要问的是谁能真正卡住货。"),
      m("carrier_bill", "If the buyer names the forwarder, require the carrier's bill made out to order", "接受指定货代须出船东单、TO ORDER抬头", "We accept your forwarder on condition that the shipping line's own bill of lading is issued, consigned to order, with release only against originals confirmed in writing.", "Our forwarder only issues house bills, it is cheaper and faster.", "A forwarder's own bill may give you no title at all. Cheaper and faster for whom?", "货代单可能根本不具备物权效力；更便宜更快，是对谁而言？"),
      m("no_early_release", "No telex release until the balance has cleared", "尾款到账前不电放", "Telex release will be arranged the same day our bank confirms the balance.", "The cargo has arrived and storage is charging. Release first, we pay tomorrow.", "The Dubai case in the base: same buyer paid on time only for the shipment he could not collect without the bill.", "案例库里的迪拜案例：同一个客户，只有不放单提不走的那票才按时付款。"),
    ] },
  { id: "abandon_squeeze", name: { en: "Buyer stalls at the port to force a discount", zh: "弃货压价" }, how: { en: "With the goods made or already at destination, the buyer delays or walks away until the price drops.", zh: "货已做好或已到港，买方拖延或弃货，直到卖方降价。" },
    wreckStage: "arrival", steerStage: "terms", hallmarks: ["dp_da", "low_deposit", "custom_goods", "goods_at_port_unpaid"], defusedBy: ["full_before_shipment", "credit_insurance"],
    mitigations: [
      m("deposit_covers", "Set the deposit to cover freight both ways and the resale loss", "定金要覆盖往返运费和转卖损失", "For this destination we require a deposit of at least 40% and the balance before shipment.", "30% is the market standard. Your competitor accepted 20%.", "The right deposit is the one that makes abandoning the cargo cost the buyer more than taking it.", "合适的定金比例，是让买方弃货比收货更亏的那个比例。"),
      m("exit_plan", "Before shipping, know the return rule and a second buyer at destination", "发货前弄清退运规则并备好当地第二买家", "Please note that title remains with us until full payment, and we reserve the right to resell or return the cargo if documents are not taken up within 10 days of arrival.", "If you do not reduce the price we will leave the goods at the port.", "In India, Turkey and Brazil returning cargo needs the consignee's consent, and the buyer knows it. Your leverage has to exist before the ship sails.", "在印度、土耳其、巴西，退运需要原收货人同意，买方很清楚这一点；筹码必须在开船前就准备好。"),
    ] },
  { id: "balance_withheld", name: { en: "Balance withheld after delivery", zh: "收货后拒付尾款" }, how: { en: "The buyer has the goods and uses a quality complaint to hold back the balance.", zh: "买方已收货，以质量异议为由扣住尾款。" },
    wreckStage: "payment", steerStage: "terms", hallmarks: ["balance_after_arrival"], defusedBy: ["third_party_inspection", "full_before_shipment", "credit_insurance", "signed_contract"],
    mitigations: [
      m("inspect_before", "Agree independent inspection before shipment as final", "约定装运前第三方检验为最终依据", "Quality will be determined by SGS pre-shipment inspection against the sealed sample; the inspection report is final.", "We will inspect ourselves when the goods arrive. That is how we always work.", "Inspection at destination puts the evidence in the buyer's hands after he has the goods.", "到货后由买方自验，等于货到他手里之后证据也由他掌握。"),
      m("objection_window", "Write a deadline for written objections into the contract", "合同写明书面异议期限", "Any claim must be made in writing with evidence within 7 days of receipt; otherwise the goods are deemed accepted.", "We need more time, our end customers may complain later.", "The seven-day clause is what turned the Philippines case in the seller's favour.", "正是这条7日异议条款，让菲律宾那个案例转向对卖方有利。"),
    ] },
  { id: "customs_seizure", name: { en: "Seizure and penalties", zh: "查扣与处罚" }, how: { en: "Under-declared value, a borrowed exporter name or unauthorised branding gets the cargo held, the seller fined or its funds frozen.", zh: "低报货值、借用抬头或仿牌，导致货物被扣、卖方被罚或资金被冻结。" },
    wreckStage: "shipping", steerStage: "terms", hallmarks: ["under_invoice", "brand_logo"], defusedBy: [],
    mitigations: [
      m("true_value", "Declare the true value and product on every document", "所有单据如实申报货值与品名", "We issue one invoice at the true transaction value and cannot provide a second invoice for customs.", "Everyone does it. Just put a lower value so we pay less duty.", "In the US case the saving was $80k and the penalty $280k plus three years of back duties.", "美国那个案例里，省下的是8万美金，罚的是28万美金再加三年补税。"),
    ] },
  { id: "sanctions_funds", name: { en: "Sanctions and blocked payments", zh: "制裁与收款被退" }, how: { en: "Money linked to a sanctioned destination is returned or frozen by the bank, even after it has arrived.", zh: "与受制裁目的国有关的款项被银行退回或冻结，即使已经到账。" },
    wreckStage: "payment", steerStage: "inquiry", hallmarks: ["sanctions_destination", "disguise_destination"], defusedBy: [],
    mitigations: [
      m("screen_first", "Screen the buyer, goods and bank route before quoting", "报价前筛查买方、货物和收款路径", "Before quoting we need the end user, the final destination and the paying bank, and we will confirm with our bank that it can receive the payment.", "Do not write our country on the documents and there will be no problem.", "Hiding the destination does not remove the risk; it adds a false declaration to it.", "隐瞒目的国不会消除风险，只会再加上一条虚假申报。"),
    ] },
  { id: "compliance_docs", name: { en: "Missing product or transport documents", zh: "认证与运输单证缺失" }, how: { en: "The goods cannot ship or clear because a battery document or destination certificate is missing.", zh: "缺少电池运输文件或目的国认证，货无法出运或清关。" },
    wreckStage: "shipping", steerStage: "terms", hallmarks: ["battery_no_docs"], defusedBy: ["battery_docs_ready", "cert_ready"],
    mitigations: [
      m("docs_in_quote", "Settle who provides which certificate before the price is agreed", "定价前明确各项认证由谁办理", "Our price includes UN38.3 and MSDS for sea freight. Destination conformity certification is arranged by the importer unless agreed otherwise in writing.", "Certificates are your job, it should be included.", "Whoever pays, the cost and lead time must be in the quote. Found after production, it becomes a delay claim.", "不管谁出钱，费用和周期都要写进报价；生产完才发现，就会变成延期索赔。"),
    ] },
];

export const REEF_BY_ID = Object.fromEntries(REEFS.map((x) => [x.id, x])) as Record<ReefId, ReefDef>;

export interface Country {
  code: string;
  name: Bi;
  region: string;
  patterns: RegExp;
  /** Flags below are as commonly reported in the corpus; each needs checking with a forwarder for the shipment in hand. */
  noObl?: boolean;
  returnConsent?: boolean;
  sanctions?: boolean;
  fxRisk?: boolean;
  /** Mandatory conformity scheme for consumer electronics, if any. */
  cert?: string;
}

const c = (code: string, en: string, zh: string, region: string, patterns: RegExp, flags: Partial<Country> = {}): Country => ({ code, name: { en, zh }, region, patterns, ...flags });

export const COUNTRIES: Country[] = [
  c("AE", "UAE", "阿联酋", "ME", /迪拜|阿联酋|杰贝阿里|\bUAE\b|Dubai|Emirates|Jebel Ali|Abu Dhabi/i, { cert: "ECAS/EQM; TDRA approval for radio devices" }),
  c("SA", "Saudi Arabia", "沙特", "ME", /沙特|Saudi|Jeddah|Riyadh|Dammam/i, { cert: "SABER (SASO)" }),
  c("IR", "Iran", "伊朗", "ME", /伊朗|\bIran\b/i, { sanctions: true }),
  c("TR", "Turkey", "土耳其", "ME", /土耳其|Turkey|Türkiye|Istanbul/i, { returnConsent: true }),
  c("EG", "Egypt", "埃及", "ME", /埃及|Egypt/i, { fxRisk: true, returnConsent: true }),
  c("JO", "Jordan", "约旦", "ME", /约旦|Jordan/i),
  c("BR", "Brazil", "巴西", "LATAM", /巴西|Brazil|Santos/i, { noObl: true, returnConsent: true, cert: "INMETRO/ANATEL" }),
  c("AR", "Argentina", "阿根廷", "LATAM", /阿根廷|Argentina/i, { noObl: true, fxRisk: true }),
  c("VE", "Venezuela", "委内瑞拉", "LATAM", /委内瑞拉|Venezuela/i, { noObl: true }),
  c("NI", "Nicaragua", "尼加拉瓜", "LATAM", /尼加拉瓜|Nicaragua/i, { noObl: true }),
  c("EC", "Ecuador", "厄瓜多尔", "LATAM", /厄瓜多尔|Ecuador/i),
  c("MX", "Mexico", "墨西哥", "LATAM", /墨西哥|Mexico/i, { cert: "NOM" }),
  c("LATAM", "Latin America", "中南美", "LATAM", /中南美|南美洲?|Latin America|South America/i, { noObl: true }),
  c("NG", "Nigeria", "尼日利亚", "AF", /尼日利亚|Nigeria|Lagos/i, { fxRisk: true }),
  c("AO", "Angola", "安哥拉", "AF", /安哥拉|Angola/i, { noObl: true }),
  c("TZ", "Tanzania", "坦桑尼亚", "AF", /坦桑尼亚|Tanzania/i),
  c("IN", "India", "印度", "SA", /印度(?!尼)|\bIndia\b|Nhava Sheva|Mumbai/i, { returnConsent: true, cert: "BIS" }),
  c("PK", "Pakistan", "巴基斯坦", "SA", /巴基斯坦|Pakistan/i, { fxRisk: true }),
  c("BD", "Bangladesh", "孟加拉", "SA", /孟加拉|Bangladesh/i, { fxRisk: true }),
  c("RU", "Russia", "俄罗斯", "CIS", /俄罗斯|对俄|俄款|毛子|Russia/i, { sanctions: true }),
  c("PH", "Philippines", "菲律宾", "SEA", /菲律宾|Philippines/i),
  c("MY", "Malaysia", "马来西亚", "SEA", /马来西亚|Malaysia/i),
  c("TH", "Thailand", "泰国", "SEA", /泰国|Thailand/i),
  c("SG", "Singapore", "新加坡", "SEA", /新加坡|Singapore/i),
  c("KR", "South Korea", "韩国", "EA", /韩国|Korea/i),
  c("US", "United States", "美国", "NA", /美国|\bUSA\b|\bU\.S\.|United States|Los Angeles|New York/i, { cert: "FCC" }),
  c("NA", "North America", "北美", "NA", /北美|North America/i),
  c("AU", "Australia", "澳大利亚", "OC", /澳大利亚|澳洲|Australia/i),
  c("GB", "United Kingdom", "英国", "EU", /英国|英企|\bUK\b|United Kingdom|Britain/i, { cert: "UKCA" }),
  c("GR", "Greece", "希腊", "EU", /希腊|Greece/i, { cert: "CE" }),
  c("IT", "Italy", "意大利", "EU", /意大利|Italy/i, { cert: "CE" }),
  c("ES", "Spain", "西班牙", "EU", /西班牙|Spain|Barcelona/i, { cert: "CE" }),
  c("AT", "Austria", "奥地利", "EU", /奥地利|Austria/i, { cert: "CE" }),
  c("FR", "France", "法国", "EU", /法国|France|Le Havre|Marseille/i, { cert: "CE" }),
  c("DE", "Germany", "德国", "EU", /德国|Germany|Hamburg/i, { cert: "CE" }),
];
export const COUNTRY_BY_CODE = Object.fromEntries(COUNTRIES.map((x) => [x.code, x])) as Record<string, Country>;

export const INDUSTRIES: { id: string; patterns: RegExp; battery?: boolean; electronic?: boolean }[] = [
  { id: "electronics", electronic: true, battery: true, patterns: /蓝牙|音箱|耳机|充电宝|移动电源|智能穿戴|手表|无人机|电动车动力电池|bluetooth|speaker|earbuds?|headphones?|power ?bank|wearable|smart ?watch|drone|lithium|rechargeable/i },
  { id: "electronics", electronic: true, patterns: /电子|元器件|鼠标|LED|灯具|electronic|component|charger|router|camera/i },
  { id: "garments", patterns: /服装|POLO|童装|制衣|garment|apparel|clothing|shirt/i },
  { id: "furniture", patterns: /家具|furniture/i },
  { id: "machinery", patterns: /设备|机电|封口机|轴承|机械|machine|equipment|bearing/i },
  { id: "metals", patterns: /钢材|电解铜|steel|copper/i },
  { id: "hardware", patterns: /五金|阀门|工具|hardware|valve|tools?/i },
  { id: "agri", patterns: /大蒜|苹果|桂圆|农产品|garlic|apple|fruit/i },
  { id: "textiles", patterns: /纱线|纺织|yarn|textile|fabric/i },
  { id: "home", patterns: /家居|摆件|卫浴|橱柜|home ?ware|sanitary/i },
];
