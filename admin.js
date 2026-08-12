const cfg=window.ONEUP_CONFIG;
const ready=cfg && cfg.SUPABASE_URL.startsWith("http") && !cfg.SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");
const sb=ready?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY):null;
let products=[],orders=[],editingId=null;

const $=id=>document.getElementById(id);
function money(n){return "৳"+Number(n||0).toLocaleString("en-BD")}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
function toast(msg,err=false){const t=$("toast");t.textContent=msg;t.className=`toast ${err?"err":"ok"}`;setTimeout(()=>t.classList.add("hidden"),3000)}
function msg(text,err=true){$("loginMsg").textContent=text;$("loginMsg").style.color=err?"#b33":"#167744"}

async function boot(){
 if(!sb){msg("Open config.js and add your Supabase URL + publishable key.");return}
 const {data:{session}}=await sb.auth.getSession();
 if(session) showApp(session.user);
 sb.auth.onAuthStateChange((_e,s)=>s?showApp(s.user):showLogin());
}
function showLogin(){$("loginView").classList.remove("hidden");$("appView").classList.add("hidden")}
async function showApp(user){$("loginView").classList.add("hidden");$("appView").classList.remove("hidden");$("adminEmail").textContent=user.email||"";await refreshAll()}
$("loginForm").onsubmit=async e=>{
 e.preventDefault();if(!sb){msg("Supabase is not configured.");return}
 const {error}=await sb.auth.signInWithPassword({email:$("email").value,password:$("password").value});
 if(error)msg(error.message);else msg("",false)
}
$("logout").onclick=async()=>{await sb.auth.signOut()}
async function refreshAll(){await Promise.all([loadProducts(),loadOrders()])}

async function loadProducts(){
 const {data,error}=await sb.from("products").select("*").order("created_at",{ascending:false});
 if(error){toast(error.message,true);return} products=data||[];renderProducts();$("statProducts").textContent=products.length
}
function renderProducts(){
 $("productsTable").innerHTML=products.length?products.map(p=>`<tr>
<td>${p.image_url?`<img class="thumb" src="${esc(p.image_url)}">`:"👕"}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td>${p.is_active?'<span class="status delivered">Active</span>':'<span class="status cancelled">Hidden</span>'}</td>
<td><div class="action-row"><button class="btn outline mini" onclick="editProduct('${p.id}')">Edit</button><button class="btn danger mini" onclick="deleteProduct('${p.id}')">Delete</button></div></td></tr>`).join(""):`<tr><td colspan="7">No products yet.</td></tr>`
}

$("newProduct").onclick=()=>openProduct();
function openProduct(p=null){
 editingId=p?.id||null;$("modalTitle").textContent=p?"Edit Product":"Add Product";$("productId").value=p?.id||"";
 $("name").value=p?.name||"";$("category").value=p?.category||"T-Shirt";$("price").value=p?.price??"";$("stock").value=p?.stock??0;$("description").value=p?.description||"";
 $("image").value="";$("imagePreview").innerHTML=p?.image_url?`<img src="${esc(p.image_url)}">`:"";$("productModal").classList.remove("hidden");
}
window.editProduct=id=>openProduct(products.find(p=>p.id===id));
$("closeProduct").onclick=()=>$("productModal").classList.add("hidden");
$("image").onchange=()=>{const f=$("image").files[0];if(f){const u=URL.createObjectURL(f);$("imagePreview").innerHTML=`<img src="${u}">`}};

async function uploadImage(file){
 const ext=(file.name.split(".").pop()||"jpg").toLowerCase(),path=`products/${crypto.randomUUID()}.${ext}`;
 const {error}=await sb.storage.from("product-images").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
 if(error)throw error;
 const {data}=sb.storage.from("product-images").getPublicUrl(path);return data.publicUrl;
}
$("productForm").onsubmit=async e=>{
 e.preventDefault();
 try{
  let image_url=editingId?products.find(p=>p.id===editingId)?.image_url||null:null;
  const file=$("image").files[0];if(file)image_url=await uploadImage(file);
  const row={name:$("name").value.trim(),category:$("category").value,price:Number($("price").value),stock:Number($("stock").value),description:$("description").value.trim(),image_url,is_active:true};
  if(editingId){const {error}=await sb.from("products").update(row).eq("id",editingId);if(error)throw error;toast("Product updated")}
  else{const {error}=await sb.from("products").insert(row);if(error)throw error;toast("Product added")}
  $("productModal").classList.add("hidden");await loadProducts();
 }catch(err){toast(err.message,true)}
};
window.deleteProduct=async id=>{
 if(!confirm("Delete this product?"))return;
 const {error}=await sb.from("products").delete().eq("id",id);if(error)toast(error.message,true);else{toast("Product deleted");await loadProducts()}
}

async function loadOrders(){
 const {data,error}=await sb.from("orders").select("*").order("created_at",{ascending:false});
 if(error){toast(error.message,true);return}orders=data||[];$("statOrders").textContent=orders.length;$("statPending").textContent=orders.filter(o=>o.status==="pending").length;renderOrders()
}
function renderOrders(){
 const filter=$("statusFilter").value;const list=filter==="all"?orders:orders.filter(o=>o.status===filter);
 $("ordersTable").innerHTML=list.length?list.map(o=>`<tr>
<td><b>#${esc(o.id.slice(0,8))}</b></td><td><b>${esc(o.customer_name)}</b><br>${esc(o.customer_phone)}</td><td>${esc(o.product_name)} × ${o.quantity}</td><td>${money(o.total)}</td><td>${new Date(o.created_at).toLocaleString()}</td>
<td><span class="status ${esc(o.status)}">${esc(o.status)}</span></td><td><div class="action-row"><button class="btn outline mini" onclick="viewOrder('${o.id}')">View</button><select class="statusSelect" data-id="${o.id}"><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div></td></tr>`).join(""):`<tr><td colspan="7">No orders found.</td></tr>`;
 document.querySelectorAll(".statusSelect").forEach(s=>{s.value=orders.find(o=>o.id===s.dataset.id)?.status||"pending";s.onchange=()=>updateStatus(s.dataset.id,s.value)})
}
window.updateStatus=async(id,status)=>{
 const {error}=await sb.from("orders").update({status}).eq("id",id);if(error)toast(error.message,true);else{toast("Order status updated");await loadOrders()}
}
window.viewOrder=id=>{
 const o=orders.find(x=>x.id===id);if(!o)return;
 $("orderHeading").textContent=`Order #${o.id.slice(0,8)}`;
 $("orderDetails").innerHTML=`<div class="order-detail">
<div class="detail-row"><small>Customer</small><strong>${esc(o.customer_name)} — ${esc(o.customer_phone)}</strong></div>
<div class="detail-row"><small>Address</small><strong>${esc(o.customer_address)}</strong></div>
<div class="detail-row"><small>Product</small><strong>${esc(o.product_name)} × ${o.quantity} — ${money(o.total)}</strong></div>
<div class="detail-row"><small>Note</small><strong>${esc(o.note||"—")}</strong></div>
<div class="detail-row"><small>Order date</small><strong>${new Date(o.created_at).toLocaleString()}</strong></div>
</div>`;
 $("orderModal").classList.remove("hidden");
}
$("closeOrder").onclick=()=>$("orderModal").classList.add("hidden");
$("statusFilter").onchange=renderOrders;$("refreshOrders").onclick=loadOrders;
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));t.classList.add("active");const p=t.dataset.tab;$("productsTab").classList.toggle("hidden",p!=="products");$("ordersTab").classList.toggle("hidden",p!=="orders")});
boot();
