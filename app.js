(() => {
  const data = window.CATALOG;
  const CART_KEY = 'aoxiang-catalog-cart-v1';

  const els = {
    title: document.getElementById('shopTitle'),
    noticeBar: document.getElementById('noticeBar'),
    catNav: document.getElementById('categoryNav'),
    catTitle: document.getElementById('currentCatTitle'),
    resultCount: document.getElementById('resultCount'),
    list: document.getElementById('productList'),
    searchInput: document.getElementById('searchInput'),
    clearSearch: document.getElementById('clearSearch'),
    totalPrice: document.getElementById('totalPrice'),
    savedHint: document.getElementById('savedHint'),
    summarySub: document.getElementById('summarySub'),
    summaryBtn: document.getElementById('summaryBtn'),
    openCartBtn: document.getElementById('openCartBtn'),
    cartBadge: document.getElementById('cartBadge'),
    cartMask: document.getElementById('cartMask'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartBody: document.getElementById('cartBody'),
    cartBreakdown: document.getElementById('cartBreakdown'),
    clearCartBtn: document.getElementById('clearCartBtn'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    copyOrderBtn: document.getElementById('copyOrderBtn'),
    tipsBtn: document.getElementById('tipsBtn'),
    tipsMask: document.getElementById('tipsMask'),
    tipsModal: document.getElementById('tipsModal'),
    tipsList: document.getElementById('tipsList'),
    closeTipsBtn: document.getElementById('closeTipsBtn'),
    okTipsBtn: document.getElementById('okTipsBtn'),
    shareBtn: document.getElementById('shareBtn'),
    zoomModal: document.getElementById('zoomModal'),
    zoomImg: document.getElementById('zoomImg'),
    zoomCaption: document.getElementById('zoomCaption'),
    closeZoomBtn: document.getElementById('closeZoomBtn'),
    toast: document.getElementById('toast'),
  };

  let activeCat = -1; // -1 = 全部商品
  let keyword = '';
  let cart = loadCart();
  let toastTimer = null;

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }

  function money(cents) {
    const val = cents / 100;
    return '¥' + (Number.isInteger(val) ? val : val.toFixed(2));
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2000);
  }

  function calcBill() {
    const r = data.rules;
    const lines = [];
    let count = 0;
    let subtotal = 0;
    let saved = 0;

    for (const p of data.products) {
      const qty = Number(cart[p.id] || 0);
      if (!Number.isInteger(qty) || qty <= 0) continue;
      const groupDiscount =
        r.groupSize > 0
          ? Math.floor(qty / r.groupSize) * Math.min(r.discount, p.price * r.groupSize - 1)
          : 0;
      count += qty;
      subtotal += p.price * qty;
      saved += groupDiscount;
      lines.push({
        product: p,
        qty,
        lineSubtotal: p.price * qty,
        lineDiscount: groupDiscount,
        lineTotal: p.price * qty - groupDiscount,
      });
    }

    const shipping = count > 0 && (!r.freeAt || count < r.freeAt) ? r.fee : 0;
    const total = subtotal - saved + shipping;
    return { lines, count, subtotal, saved, shipping, total };
  }

  function renderCategories() {
    els.catNav.innerHTML = '';
    const counts = new Array(data.categories.length).fill(0);
    for (const p of data.products) counts[p.cat]++;

    const allBtn = makeCatBtn(-1, '全部商品', data.products.length);
    els.catNav.appendChild(allBtn);

    data.categories.forEach((name, idx) => {
      els.catNav.appendChild(makeCatBtn(idx, name, counts[idx]));
    });
  }

  function makeCatBtn(id, label, count) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn' + (activeCat === id ? ' active' : '');
    btn.dataset.cat = String(id);
    const titleSpan = document.createElement('span');
    titleSpan.textContent = label;
    const cntSpan = document.createElement('span');
    cntSpan.className = 'cat-cnt';
    cntSpan.textContent = `${count}款`;
    btn.append(titleSpan, cntSpan);
    btn.addEventListener('click', () => {
      activeCat = id;
      renderCategories();
      renderProducts();
      document.querySelector('.product-pane').scrollTop = 0;
    });
    return btn;
  }

  function renderProducts() {
    const q = keyword.trim().toLowerCase();
    const filtered = data.products.filter((p) => {
      const catOk = activeCat === -1 || p.cat === activeCat;
      const kwOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return catOk && kwOk;
    });

    els.catTitle.textContent = activeCat === -1 ? (q ? '搜索结果' : '全部商品') : data.categories[activeCat];
    els.resultCount.textContent = `${filtered.length} 款`;
    els.list.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '没有找到匹配的商品，换个关键词试试';
      els.list.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const p of filtered) {
      const qty = Number(cart[p.id] || 0);
      const card = document.createElement('article');
      card.className = 'product-card';

      const thumb = document.createElement('div');
      if (p.image) {
        thumb.className = 'thumb';
        const img = document.createElement('img');
        img.src = p.image;
        img.alt = p.name;
        img.loading = 'lazy';
        img.decoding = 'async';
        thumb.appendChild(img);
        thumb.addEventListener('click', () => openZoom(p));
      } else {
        thumb.className = 'thumb empty';
        thumb.textContent = '暂无图片';
      }

      const info = document.createElement('div');
      info.className = 'info';

      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = p.name;

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = p.description ? `${p.category} · ${p.description}` : p.category;

      const bottom = document.createElement('div');
      bottom.className = 'bottom-line';

      const priceWrap = document.createElement('div');
      const price = document.createElement('span');
      price.className = 'price';
      price.textContent = money(p.price);
      priceWrap.appendChild(price);
      if (p.price === 888800) {
        const note = document.createElement('span');
        note.className = 'price-note';
        note.textContent = '询价';
        priceWrap.appendChild(note);
      }

      const stepper = makeStepper(p.id, qty);
      bottom.append(priceWrap, stepper);
      info.append(name, meta, bottom);
      card.append(thumb, info);
      frag.appendChild(card);
    }
    els.list.appendChild(frag);
  }

  function makeStepper(productId, qty) {
    const wrap = document.createElement('div');
    wrap.className = 'stepper';

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'minus';
    minus.textContent = '−';
    minus.disabled = qty <= 0;
    minus.setAttribute('aria-label', '减少数量');
    minus.addEventListener('click', () => adjustQty(productId, -1));

    const count = document.createElement('span');
    count.className = 'qty';
    count.textContent = qty > 0 ? String(qty) : '0';

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'plus';
    plus.textContent = '+';
    plus.setAttribute('aria-label', '增加数量');
    plus.addEventListener('click', () => adjustQty(productId, 1));

    wrap.append(minus, count, plus);
    return wrap;
  }

  function adjustQty(productId, delta) {
    const next = Math.max(0, Number(cart[productId] || 0) + delta);
    if (next > 0) cart[productId] = next;
    else delete cart[productId];
    saveCart();
    renderProducts();
    renderSummary();
    if (!els.cartDrawer.hidden) renderCartDrawer();
  }

  function renderSummary() {
    const bill = calcBill();
    els.totalPrice.textContent = money(bill.total);
    if (bill.saved > 0) {
      els.savedHint.textContent = `已省 ${money(bill.saved)}`;
      els.savedHint.hidden = false;
    } else {
      els.savedHint.hidden = true;
    }

    if (bill.count === 0) {
      els.summarySub.textContent = `已选 0 件 · 满${data.rules.freeAt}包包邮`;
      els.cartBadge.hidden = true;
    } else {
      const shipText = bill.shipping === 0 ? '已包邮' : `含运费${money(bill.shipping)}（差${data.rules.freeAt - bill.count}件包邮）`;
      els.summarySub.textContent = `已选 ${bill.count} 件 · ${shipText}`;
      els.cartBadge.textContent = String(bill.count);
      els.cartBadge.hidden = false;
    }
  }

  function renderCartDrawer() {
    const bill = calcBill();
    els.cartBody.innerHTML = '';

    if (bill.lines.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '清单还是空的，先去挑选商品吧';
      els.cartBody.appendChild(empty);
      els.cartBreakdown.innerHTML = '合计：<strong>¥0</strong>';
      els.copyOrderBtn.disabled = true;
      els.copyOrderBtn.style.opacity = '0.5';
      return;
    }

    els.copyOrderBtn.disabled = false;
    els.copyOrderBtn.style.opacity = '1';

    for (const line of bill.lines) {
      const row = document.createElement('div');
      row.className = 'cart-row';

      const info = document.createElement('div');
      info.className = 'cart-row-info';

      const name = document.createElement('div');
      name.className = 'cart-row-name';
      name.textContent = line.product.name;

      const price = document.createElement('div');
      price.className = 'cart-row-price';
      price.textContent =
        `${money(line.product.price)} × ${line.qty} = ${money(line.lineTotal)}` +
        (line.lineDiscount > 0 ? `（已减${money(line.lineDiscount)}）` : '');

      info.append(name, price);
      row.append(info, makeStepper(line.product.id, line.qty));
      els.cartBody.appendChild(row);
    }

    const parts = [
      `商品小计：${money(bill.subtotal)}`,
      bill.saved > 0 ? `整条优惠：-${money(bill.saved)}` : '',
      `运费：${bill.shipping === 0 ? '包邮' : money(bill.shipping)}`,
    ].filter(Boolean);
    els.cartBreakdown.innerHTML =
      `${parts.join(' ｜ ')}<br>共 ${bill.count} 件，预估合计：<strong>${money(bill.total)}</strong>`;
  }

  function buildOrderText() {
    const bill = calcBill();
    const lines = [
      `【${data.title} - 订单清单】`,
      ...bill.lines.map(
        (l, idx) =>
          `${idx + 1}. ${l.product.name} × ${l.qty} = ${money(l.lineTotal)}` +
          (l.lineDiscount > 0 ? ` (优惠${money(l.lineDiscount)})` : '')
      ),
      '----------------',
      `共 ${bill.count} 件`,
      bill.saved > 0 ? `整条优惠：-${money(bill.saved)}` : null,
      `运费：${bill.shipping === 0 ? '包邮' : money(bill.shipping)}`,
      `预估合计：${money(bill.total)}`,
    ].filter(Boolean);
    return lines.join('\n');
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMsg);
    } catch {
      showToast('复制失败，请长按手动复制');
    }
  }

  function openCart() {
    renderCartDrawer();
    els.cartMask.hidden = false;
    els.cartDrawer.hidden = false;
  }

  function closeCart() {
    els.cartMask.hidden = true;
    els.cartDrawer.hidden = true;
  }

  function openTips() {
    els.tipsMask.hidden = false;
    els.tipsModal.hidden = false;
  }

  function closeTips() {
    els.tipsMask.hidden = true;
    els.tipsModal.hidden = true;
  }

  function openZoom(p) {
    els.zoomImg.src = p.image;
    els.zoomImg.alt = p.name;
    els.zoomCaption.textContent = `${p.name} · ${money(p.price)}`;
    els.zoomModal.hidden = false;
  }

  function closeZoom() {
    els.zoomModal.hidden = true;
  }

  // Init content
  document.title = data.title;
  els.title.textContent = data.title;
  els.noticeBar.textContent = data.notice;
  data.tips.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    els.tipsList.appendChild(li);
  });

  // Bind events
  els.searchInput.addEventListener('input', (e) => {
    keyword = e.target.value;
    els.clearSearch.hidden = !keyword;
    renderProducts();
  });
  els.clearSearch.addEventListener('click', () => {
    keyword = '';
    els.searchInput.value = '';
    els.clearSearch.hidden = true;
    renderProducts();
  });

  els.openCartBtn.addEventListener('click', openCart);
  els.summaryBtn.addEventListener('click', openCart);
  els.cartMask.addEventListener('click', closeCart);
  els.closeCartBtn.addEventListener('click', closeCart);
  els.clearCartBtn.addEventListener('click', () => {
    if (Object.keys(cart).length === 0) return;
    cart = {};
    saveCart();
    renderProducts();
    renderSummary();
    renderCartDrawer();
    showToast('已清空清单');
  });
  els.copyOrderBtn.addEventListener('click', () => {
    const text = buildOrderText();
    copyText(text, '已复制订单清单，去微信粘贴发送即可');
  });

  els.tipsBtn.addEventListener('click', openTips);
  els.tipsMask.addEventListener('click', closeTips);
  els.closeTipsBtn.addEventListener('click', closeTips);
  els.okTipsBtn.addEventListener('click', closeTips);

  els.shareBtn.addEventListener('click', () => {
    copyText(window.location.href, '已复制当前页面链接');
  });

  els.zoomModal.addEventListener('click', (e) => {
    if (e.target === els.zoomModal || e.target === els.closeZoomBtn) closeZoom();
  });

  // Render initial UI
  renderCategories();
  renderProducts();
  renderSummary();
})();
