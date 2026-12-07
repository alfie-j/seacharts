/**
 * Synthetic control deals, written by hand for this prototype. They are NOT from Zhihu.
 * The corpus contains almost no "nothing went wrong" stories, so these exist only to
 * measure how often the system raises an alarm on an ordinary, well-protected deal.
 */
export const CONTROLS: { id: string; text: string }[] = [
  { id: "ctl-1", text: "Repeat order from our German customer for 2,000 pcs LED panel lights, CIF Hamburg. 30% deposit received by T/T, balance before shipment. CE and RoHS reports attached. SGS pre-shipment inspection booked. We arrange the shipment with our own forwarder; carrier's bill of lading, consigned to order." },
  { id: "ctl-2", text: "荷兰客户订购办公椅500件，CIF鹿特丹。40%定金已到账，尾款发货前付清，款到发货。我司自己的货代订舱，出船东单。已签销售合同，约定收货后7日内书面提出异议，逾期未提出异议的视为合格。" },
  { id: "ctl-3", text: "Japanese importer, 1,200 units of stainless steel cookware, FOB Ningbo. Payment 100% T/T in advance, funds confirmed by our bank yesterday. Third-party inspection by BV before loading. Sales contract signed." },
  { id: "ctl-4", text: "加拿大客户采购户外家具两个40HQ，CFR温哥华。30%定金，尾款装柜前付清。我们核实了公司注册信息并做了资信报告，客户也来工厂实地考察过。已投保中信保。" },
  { id: "ctl-5", text: "Order from a Singapore distributor for 3,000 phone cases, CIF Singapore. 50% deposit, balance before shipment, paid from the buyer's company account to our company account. Our forwarder, master B/L to order. Company verified with a credit report." },
];
