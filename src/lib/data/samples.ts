/** Example deal papers for the demo. Written by hand; the buyers are invented. */
export const SAMPLES: { id: string; label: { en: string; zh: string }; text: string }[] = [
  {
    id: "dubai",
    label: { en: "Dubai, Bluetooth speakers", zh: "迪拜 · 蓝牙音箱" },
    text: `From: Khalid <khalid.gulfstar@gmail.com>
Subject: Order 5,000 pcs Bluetooth speaker - Gulf Star General Trading LLC, Dubai

Dear Lily,
We are a trading company based in Dubai and want long-term cooperation. Your price is OK for us, no need to discount. First order 5,000 pcs model BT-20, FOB Shenzhen, destination Jebel Ali.
Payment: 30% deposit by T/T, balance against copy of B/L. Our own forwarder in Shenzhen will contact you to pick up the cargo; they will issue the house B/L.
The deposit will be paid by our partner company in Hong Kong, same money, do not worry.
When the cargo arrives please arrange telex release so we can clear fast, we will pay the balance immediately after.
Please confirm today, it is urgent.

业务员备注：新客户，第一次合作，没视频过。客户说货代是他们长期合作的，运费便宜。还没签合同，先发了PI。`,
  },
  {
    id: "brazil",
    label: { en: "Brazil, furniture on D/P", zh: "巴西 · 家具 D/P" },
    text: `巴西圣保罗客户，办公家具两个40HQ，FOB深圳，客户指定货代，出的是货代单。付款方式 D/P at sight，没有定金。
货物已经到港两周，客户一直没有去银行赎单。昨天客户发邮件说：最近市场行情不好，雷亚尔贬值，要求降价30%，否则不提货。
货代说港口堆存费每天在涨。正本提单还在我们手上。`,
  },
  {
    id: "email",
    label: { en: "Account-change email", zh: "更改收款账户邮件" },
    text: `From: jane@abctcehnology.com
Dear Wang,
Please note our company bank account has been changed due to the annual audit. Kindly use the new account below for the balance payment of USD 42,000 on PO-2405 and send us the bank slip today.
Beneficiary: ABC Technology Trading Ltd / Bank: ... / Account: ...

备注：这是合作两年的老客户Jane发来的，但邮箱后缀好像和以前差了一个字母。之前的邮件有一封被退回。`,
  },
  {
    id: "safe",
    label: { en: "Germany, protected repeat order", zh: "德国 · 条款稳妥的返单" },
    text: `Repeat order from our German customer for 2,000 pcs LED panel lights, CIF Hamburg. 30% deposit received by T/T, balance before shipment. CE and RoHS reports attached. SGS pre-shipment inspection booked. We arrange the shipment with our own forwarder; carrier's bill of lading, consigned to order.`,
  },
  {
    id: "swift",
    label: { en: "Turkey, SWIFT copy", zh: "土耳其 · 水单放单" },
    text: `Message from the buyer in Istanbul, via WhatsApp:
"My friend, I have paid the full balance USD 46,000 today. Please see the SWIFT copy (MT103) attached. The ship arrives in Mersin tomorrow, please release the original B/L today so my agent can clear the goods. Urgent, the port charges are very high."

业务员备注：客户发来的MT103水单我们看了，但银行说钱还没到账。客户是第一次合作，30%定金是到了的。`,
  },
  {
    id: "rmb",
    label: { en: "Russia, RMB from a friend", zh: "俄罗斯 · 朋友代付人民币" },
    text: `俄罗斯客户，订单金额20万美金，汽车配件。客户说因为制裁美元付不了，让他在义乌的朋友用人民币转到我们老板个人卡上，定金30%，余款见提单复印件付。
货要先发到哈萨克斯坦阿拉木图，再由他们转运到莫斯科。客户催着下周就要PI。`,
  },
];
