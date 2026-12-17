const $ = id => document.getElementById(id);
const money = n => '₹' + Number(n || 0).toFixed(2);
let books = JSON.parse(localStorage.getItem('bsa_books') || '[]');
let sales = JSON.parse(localStorage.getItem('bsa_sales') || '[]');
let currentBill = null;

function save(){localStorage.setItem('bsa_books',JSON.stringify(books));localStorage.setItem('bsa_sales',JSON.stringify(sales));}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2400);}
function showPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));
  $(name+'Page').classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name));
  const titles={dashboard:'Dashboard',books:'All Books',stock:'Stock Management',purchase:'Customer Purchase',history:'Purchase History',report:'Sales Report'};
  $('pageTitle').textContent=titles[name];renderAll();
}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();if($('username').value.trim()==='admin'&&$('password').value==='1234'){$('loginPage').classList.add('hidden');$('app').classList.remove('hidden');showPage('dashboard');}else $('loginError').textContent='Incorrect username or password.';});
$('logoutBtn').onclick=()=>{$('app').classList.add('hidden');$('loginPage').classList.remove('hidden');$('password').value='';};
$('nav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)showPage(b.dataset.page);});
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>showPage(b.dataset.go));

function renderAll(){renderDashboard();renderBooks();renderStock();renderSelects();renderHistory();renderReport();}
function renderDashboard(){
  $('totalBooks').textContent=books.length;
  $('totalStock').textContent=books.reduce((a,b)=>a+Number(b.quantity),0);
  $('totalPurchases').textContent=sales.length;
  $('totalSales').textContent=money(sales.reduce((a,s)=>a+s.total,0));
}
function renderBooks(){
  const q=($('bookSearch').value||'').toLowerCase();
  const list=books.filter(b=>String(b.id).includes(q)||b.name.toLowerCase().includes(q)||b.author.toLowerCase().includes(q));
  $('booksTable').innerHTML=list.map(b=>`<tr><td>${b.id}</td><td>${esc(b.name)}</td><td>${esc(b.author)}</td><td>${money(b.price)}</td><td>${b.quantity}</td><td><button class="action" onclick="editBook(${b.id})">Edit</button><button class="action delete" onclick="deleteBook(${b.id})">Delete</button></td></tr>`).join('');
  $('emptyBooks').classList.toggle('hidden',list.length!==0);
}
function renderStock(){
  $('stockTable').innerHTML=books.map(b=>{let status=b.quantity===0?'<span class="badge out">Out of stock</span>':b.quantity<=5?'<span class="badge low">Low stock</span>':'<span class="badge">Available</span>';return `<tr><td>${esc(b.name)}</td><td>${b.quantity}</td><td>${status}</td></tr>`}).join('');
}
function renderSelects(){
  const opts=books.map(b=>`<option value="${b.id}">${esc(b.name)} (ID: ${b.id}) — ${b.quantity} available</option>`).join('');
  $('stockBook').innerHTML=opts||'<option value="">No books available</option>';
  $('purchaseBook').innerHTML=opts||'<option value="">No books available</option>';
  updatePurchaseInfo();
}
function renderHistory(){
  $('historyTable').innerHTML=sales.slice().reverse().map(s=>`<tr><td>${new Date(s.date).toLocaleString()}</td><td>${esc(s.customer)}</td><td>${esc(s.bookName)}</td><td>${s.quantity}</td><td>${money(s.total)}</td><td><button class="action" onclick="viewBill('${s.id}')">View Bill</button></td></tr>`).join('');
  $('emptyHistory').classList.toggle('hidden',sales.length!==0);
}
function renderReport(){
  const units=sales.reduce((a,s)=>a+s.quantity,0), revenue=sales.reduce((a,s)=>a+s.total,0);
  $('reportTransactions').textContent=sales.length;$('reportUnits').textContent=units;$('reportRevenue').textContent=money(revenue);
  $('reportSummary').textContent=sales.length?`You have recorded ${sales.length} purchase(s), sold ${units} book(s), and earned ${money(revenue)} in total.`:'No sales recorded yet.';
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

$('addBookBtn').onclick=()=>openBookDialog();
$('closeDialog').onclick=()=>$('bookDialog').close();
function openBookDialog(book=null){
  $('bookForm').reset();$('editOriginalId').value=book?book.id:'';$('dialogTitle').textContent=book?'Update Book':'Add New Book';
  if(book){$('bookId').value=book.id;$('bookId').disabled=true;$('bookName').value=book.name;$('bookAuthor').value=book.author;$('bookPrice').value=book.price;$('bookQty').value=book.quantity;}
  else $('bookId').disabled=false;
  $('bookDialog').showModal();
}
window.editBook=id=>{const b=books.find(x=>x.id===id);if(b)openBookDialog(b);};
window.deleteBook=id=>{if(confirm('Delete this book?')){books=books.filter(b=>b.id!==id);save();renderAll();toast('Book deleted.');}};
$('bookForm').addEventListener('submit',e=>{
  e.preventDefault();const original=$('editOriginalId').value;
  const b={id:Number($('bookId').value),name:$('bookName').value.trim(),author:$('bookAuthor').value.trim(),price:Number($('bookPrice').value),quantity:Number($('bookQty').value)};
  if(!original&&books.some(x=>x.id===b.id)){alert('This Book ID already exists.');return;}
  if(original){const i=books.findIndex(x=>x.id===Number(original));books[i]=b;}else books.push(b);
  save();$('bookDialog').close();renderAll();toast(original?'Book updated.':'Book added successfully.');
});
$('bookSearch').addEventListener('input',renderBooks);

$('stockForm').addEventListener('submit',e=>{
  e.preventDefault();const b=books.find(x=>x.id===Number($('stockBook').value)),qty=Number($('stockQty').value);
  if(!b||qty<=0)return;
  if($('stockAction').value==='add')b.quantity+=qty;else if(qty>b.quantity){alert('Not enough stock available.');return;}else b.quantity-=qty;
  save();$('stockForm').reset();renderAll();toast('Stock updated successfully.');
});
$('purchaseBook').addEventListener('change',updatePurchaseInfo);
function updatePurchaseInfo(){const b=books.find(x=>x.id===Number($('purchaseBook').value));$('purchaseInfo').textContent=b?`Price: ${money(b.price)}   |   Available stock: ${b.quantity}`:'No book selected.';}
$('purchaseForm').addEventListener('submit',e=>{
  e.preventDefault();const b=books.find(x=>x.id===Number($('purchaseBook').value)),qty=Number($('purchaseQty').value);
  if(!b||qty<1){alert('Please select a valid book and quantity.');return;}
  if(qty>b.quantity){alert('Insufficient stock. Available quantity: '+b.quantity);return;}
  const s={id:String(Date.now()),date:new Date().toISOString(),customer:$('customerName').value.trim(),mobile:$('customerMobile').value.trim(),bookId:b.id,bookName:b.name,price:b.price,quantity:qty,total:b.price*qty};
  b.quantity-=qty;sales.push(s);save();$('purchaseForm').reset();renderAll();openBill(s);toast('Purchase successful. Bill generated.');
});
function openBill(s){currentBill=s;$('billContent').innerHTML=`<div class="bill-brand"><h2>📚 BOOK SUPPORT</h2><p>Book Shop Purchase Bill</p></div><div class="bill-line"><span>Bill No.</span><b>${s.id}</b></div><div class="bill-line"><span>Date</span><b>${new Date(s.date).toLocaleString()}</b></div><div class="bill-line"><span>Customer</span><b>${esc(s.customer)}</b></div><div class="bill-line"><span>Mobile</span><b>${esc(s.mobile)}</b></div><div class="bill-line"><span>Book</span><b>${esc(s.bookName)} (ID ${s.bookId})</b></div><div class="bill-line"><span>Price</span><b>${money(s.price)}</b></div><div class="bill-line"><span>Quantity</span><b>${s.quantity}</b></div><div class="bill-total">Total Amount: ${money(s.total)}</div><p style="text-align:center">Thank you for your purchase!</p>`;$('billDialog').showModal();}
window.viewBill=id=>{const s=sales.find(x=>x.id===id);if(s)openBill(s);};
$('closeBill').onclick=()=>$('billDialog').close();$('printBill').onclick=()=>window.print();
