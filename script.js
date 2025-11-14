const swiper=new Swiper('#swiper',{spaceBetween:20,centeredSlides:true,slidesPerView:1,loop:false,navigation:{nextEl:'.swiper-button-next',prevEl:'.swiper-button-prev'},pagination:{el:'.swiper-pagination',clickable:true}});
const slideIndexEl=document.getElementById('slideIndex');function updateSlideIndex(){slideIndexEl.textContent=(swiper.realIndex+1)+' / '+swiper.slides.length;}swiper.on('slideChange',updateSlideIndex);updateSlideIndex();let selected=null;let dragInfo=null;function getActiveOverlay(){return swiper.slides[swiper.activeIndex].querySelector('.overlay');}
function createTextItem(text=""){const el=document.createElement('div');el.className='text-item';el.tabIndex=0;el.contentEditable=false;el.innerText=text;el.style.left='40px';el.style.top='50px';el.style.fontSize=document.getElementById('fontSize').value+'px';el.style.fontFamily=document.getElementById('fontFamily').value;el.style.color=document.getElementById('fontColor').value;el.addEventListener('pointerdown',startDrag);el.addEventListener('click',e=>{e.stopPropagation();selectElement(el);});el.addEventListener('dblclick',e=>{e.stopPropagation();editElement(el);});el.addEventListener('blur',()=>{el.contentEditable=false;el.classList.remove('editing');});return el;}
document.getElementById('addText').addEventListener('click',()=>{
	const overlay = getActiveOverlay();
	// create a blank text item and immediately open it for editing
	const item = createTextItem('');
	item.style.left = '40px';
	item.style.top = '40px';
	overlay.appendChild(item);
	// select and enter edit mode so the user can type right away
	selectElement(item);
	editElement(item);
});
document.getElementById('deleteText').addEventListener('click',()=>{if(selected)selected.remove();selected=null;updateToolbar();});
// Edit button: open the selected text for editing (handy on mobile)
const editBtn = document.getElementById('editText');
if (editBtn) editBtn.addEventListener('click', ()=>{
	if (selected) {
		editElement(selected);
	} else {
		// simple feedback when nothing is selected
		alert('Select a text item first (tap the text)');
	}
});
function editElement(el){
	selectElement(el);
	el.contentEditable = true;
	el.classList.add('editing');
	// If element is empty, ensure there's a text node so caret can be placed
	if (!el.firstChild || el.firstChild.nodeType !== Node.TEXT_NODE) {
		// preserve any markup by not overwriting if there is other content
		if (!el.textContent) el.appendChild(document.createTextNode(''));
	}
	el.focus();
	const range = document.createRange();
	try{
		range.selectNodeContents(el);
		range.collapse(false);
		const sel = window.getSelection();
		sel.removeAllRanges();
		sel.addRange(range);
	}catch(err){
		// fallback: just focus the element if selection fails
		console.warn('Could not set caret inside element', err);
	}
}
function selectElement(el){if(selected)selected.classList.remove('selected');selected=el;if(selected)selected.classList.add('selected');updateToolbar();}
const fontFamily=document.getElementById('fontFamily');const fontSize=document.getElementById('fontSize');const fontColor=document.getElementById('fontColor');fontFamily.addEventListener('change',()=>{if(selected)selected.style.fontFamily=fontFamily.value;});fontSize.addEventListener('input',()=>{if(selected)selected.style.fontSize=fontSize.value+'px';});fontColor.addEventListener('input',()=>{if(selected)selected.style.color=fontColor.value;});
function updateToolbar(){if(!selected)return;const computed=window.getComputedStyle(selected);fontFamily.value=selected.style.fontFamily||computed.fontFamily||'Arial';const fs=parseInt(selected.style.fontSize||computed.fontSize,10)||18;fontSize.value=fs;fontColor.value=rgbToHex(computed.color||'#111');}
function startDrag(e){
	// Use Pointer Events for consistent multi-axis dragging and to allow disabling Swiper's touch handling
	// Don't call preventDefault() here — that can block click/dblclick events. We'll preventDefault during pointermove.
	const target = e.currentTarget;
	selectElement(target);
	const rect = target.getBoundingClientRect();
	const parentRect = target.parentElement.getBoundingClientRect();
	const startX = e.clientX;
	const startY = e.clientY;
	const origLeft = rect.left - parentRect.left;
	const origTop = rect.top - parentRect.top;
		dragInfo = { target, pointerId: e.pointerId, startX, startY, origLeft, origTop, draggingActive: false, longPressTimer: null };

		// start a long-press timer (useful on touch) to enter edit mode if user holds without moving
		dragInfo.longPressTimer = setTimeout(()=>{
			// only trigger edit if we haven't started dragging
			if (dragInfo && !dragInfo.draggingActive) editElement(target);
			// clear timer reference
			if (dragInfo) { clearTimeout(dragInfo.longPressTimer); dragInfo.longPressTimer = null; }
		}, 520);

	// add dragging class for CSS feedback
	target.classList.add('dragging');
	// temporarily prevent Swiper from handling touch gestures while we drag
	if (typeof swiper !== 'undefined') swiper.allowTouchMove = false;

	const move = ev => {
			if (!dragInfo || ev.pointerId !== dragInfo.pointerId) return;
			const curX = ev.clientX;
			const curY = ev.clientY;
			const dx = curX - dragInfo.startX;
			const dy = curY - dragInfo.startY;
			// if movement exceeds a small threshold, mark as active dragging and cancel long-press
			if (!dragInfo.draggingActive && (Math.abs(dx) > 6 || Math.abs(dy) > 6)){
				dragInfo.draggingActive = true;
				if (dragInfo.longPressTimer){ clearTimeout(dragInfo.longPressTimer); dragInfo.longPressTimer = null; }
			}
			if (!dragInfo.draggingActive) return;
			ev.preventDefault();
			dragInfo.target.style.left = Math.round(dragInfo.origLeft + dx) + 'px';
			dragInfo.target.style.top = Math.round(dragInfo.origTop + dy) + 'px';
	};

	const up = ev => {
		if (ev && dragInfo && ev.pointerId !== dragInfo.pointerId) return;
		// release pointer capture if available
		try{ if (dragInfo && dragInfo.target && dragInfo.pointerId) dragInfo.target.releasePointerCapture(dragInfo.pointerId);}catch(err){}
		document.removeEventListener('pointermove', move);
		document.removeEventListener('pointerup', up);
		document.removeEventListener('pointercancel', up);
		if (dragInfo && dragInfo.target) dragInfo.target.classList.remove('dragging');
		dragInfo = null;
		if (typeof swiper !== 'undefined') swiper.allowTouchMove = true;
	};

	// capture pointer events on the target so moves route to the element
	try{ target.setPointerCapture(e.pointerId); }catch(err){}
	document.addEventListener('pointermove', move);
	document.addEventListener('pointerup', up);
	document.addEventListener('pointercancel', up);
}
function rgbToHex(rgb){const m=rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);if(!m)return'#111111';return'#'+[1,2,3].map(i=>parseInt(m[i]).toString(16).padStart(2,'0')).join('');}

function addDefaultTexts(){
	const overlays = document.querySelectorAll('.overlay');
	if (!overlays || overlays.length === 0) return;
	// default text on slide 1
	const t1 = createTextItem('We invite you and your family\ngracious presence and blessing');
	t1.style.left = '60px';
	t1.style.top = '180px';
	overlays[0].appendChild(t1);
	// select and enter edit mode so user can type immediately
	selectElement(t1);
	editElement(t1);

	// small example text on slide 2 (optional) if slide exists
	if (overlays[1]){
		const t2 = createTextItem('This text only on slide 2');
		t2.style.left = '30px';
		t2.style.top = '80px';
		overlays[1].appendChild(t2);
	}
}

// If Swiper already initialized (created with auto init), run immediately; otherwise attach to init event
if (swiper && swiper.initialized) addDefaultTexts(); else swiper.on('init', addDefaultTexts);