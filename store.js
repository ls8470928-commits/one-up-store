const cfg=window.ONEUP_CONFIG;
const sbReady=cfg && cfg.SUPABASE_URL.startsWith("http") && !cfg.SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");
const supabase=sbReady?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY):null;
let products=[], category="All";

const wa=`https://wa.me/${cfg.WHATSAPP}`;
document.getElementById("waNav").href=wa;
document.getElementById("waHero").href=wa+`?text=${encodeURIComponent("Hello One Up, I want to know about your products.")}`;
document.getElementById("waContact").href=wa;
document.getElementById("waFloat").href=wa;
document.getElementById("year").textContent=new Date().getFullYear();

function toast(msg,err=false){const t=document.getElementById("toast");t.textContent=msg;t.className=`toast ${err?"err":"ok"}`;setTimeout(()=>t.classList.add("hidden"),3000)}
function money(n){return "৳"+Number(n).toLocaleString("en-BD")}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}

async function loadProducts(){
 const grid=document.getElementById("productGrid");
 if(!supabase){grid.innerHTML='<div class="empty">Website is ready. Add your Supabase URL and publishable key in <b>config.js</b> to connect the live database.</div>';return}
 const {data,error}=await supabase.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false});
 if(error){grid.innerHTML=`<div class="empty">Could not load products.<br>${esc(error.message)}</div>`;return}
 products=data||[];render();
}
function render(){
 const grid=document.getElementById("productGrid");
 const list=category==="All"?products:products.filter(p=>p.category===category);
 if(!list.length){grid.innerHTML='<div class="empty">No products available in this category yet.</div>';return}
 grid.innerHTML=list.map(p=>`<article class="card">
 <div class="card-img">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:`<div class="placeholder">👕</div>`}</div>
 <div class="card-body"><div class="tag">${esc(p.category)}</div><h3>${esc(p.name)}</h3><div class="desc">${esc(p.description||"Ask us for product details.")}</div><div class="price">${money(p.price)}</div><div class="stock">${p.stock>0?`In stock: ${p.stock}`:"Out of stock"}</div>
 <div class="card-actions"><button class="btn primary" ${p.stock<=0?"disabled":""} onclick="openOrder('${p.id}')">Order Now</button><a class="btn outline" target="_blank" href="${wa}?text=${encodeURIComponent(`Hello One Up, I am interested in ${p.name} - ${money(p.price)}.`)}">WhatsApp</a></div></div></article>`).join("");
}
document.querySelectorAll(".cat").forEach(b=>b.onclick=()=>{document.querySelectorAll(".cat").forEach(x=>x.classList.remove("active"));b.classList.add("active");category=b.dataset.cat;render()});

window.openOrder=function(id){
 const p=products.find(x=>x.id===id);if(!p)return;
 document.getElementById("orderProductId").value=p.id;
 document.getElementById("orderProductName").value=p.name;
 document.getElementById("orderPrice").value=p.price;
 document.getElementById("orderTitle").textContent=`Order: ${p.name}`;
 document.getElementById("quantity").value=1;
 updateTotal();document.getElementById("orderModal").classList.remove("hidden");
}
function updateTotal(){const q=Number(document.getElementById("quantity").value||1),price=Number(document.getElementById("orderPrice").value||0);document.getElementById("orderTotal").textContent=`Total: ${money(q*price)}`}
document.getElementById("quantity").oninput=updateTotal;
document.getElementById("closeOrder").onclick=()=>document.getElementById("orderModal").classList.add("hidden");

document.getElementById("orderForm").onsubmit=async e=>{
 e.preventDefault();
 if(!supabase){toast("Supabase is not connected.",true);return}
 const id=document.getElementById("orderProductId").value,p=products.find(x=>x.id===id);
 const qty=Number(document.getElementById("quantity").value),total=qty*Number(document.getElementById("orderPrice").value);
 const order={product_id:id,product_name:document.getElementById("orderProductName").value,price:Number(document.getElementById("orderPrice").value),quantity:qty,total:total,customer_name:document.getElementById("customerName").value.trim(),customer_phone:document.getElementById("customerPhone").value.trim(),customer_address:document.getElementById("customerAddress").value.trim(),note:document.getElementById("customerNote").value.trim(),status:"pending"};
 const {error}=await supabase.from("orders").insert(order);
 if(error){toast(error.message,true);return}
 document.getElementById("orderModal").classList.add("hidden");e.target.reset();
 const text=`Hello One Up, I just placed an order.\nProduct: ${order.product_name}\nQuantity: ${qty}\nTotal: ${money(total)}\nName: ${order.customer_name}\nPhone: ${order.customer_phone}`;
 window.open(wa+`?text=${encodeURIComponent(text)}`,"_blank");
 toast("Order received successfully!");
}
loadProducts();
