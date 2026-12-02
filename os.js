const measure = document.querySelector('.measure'),
	emX = measure.offsetWidth,
	emY = measure.offsetHeight;

let offsetX, offsetY, maxX, maxY, maxZindex = 1,
	lastLeft = emX, lastTop = emY * 2;

class CLIWindow extends HTMLElement {
	constructor() {
		super();
		this.classList.add('window');

		// for resize purposes
		this.minWidth = 40 * emX;
		this.minHeight = 10 * emY;
		this.lastX = 0;
		this.lastY = 0;
	}

	connectedCallback() {
		let md = this.children[0].innerText;
		this.removeChild(this.children[0]);

		this.append(this.titleBar());

		let body = document.createElement('div');
		body.classList.add('body');
		body.append(this.contents(md));
		body.append(this.scrollBar());
		this.append(body);

		makeDraggable(this);

		this.addEventListener('click', (e) => {
			if (!e.target.classList.contains('close')) {
				setActive(this);
			}
		});
		this.setSize(60 * emX, 22 * emY, true);
	}

	titleBar() {
		let titleBar = document.createElement('div');
		titleBar.classList.add('titlebar');
		titleBar.innerHTML =
			`<span>${this.getAttribute('title') || 'Window'}</span>`;	
		let close = document.createElement('a');
		close.classList.add('close');
		close.innerText = 'X';
		close.onclick = () => this.hide();
		titleBar.append(close);
		return titleBar;
	}

	contents(md) {
		this.contents = document.createElement('div');
		this.contents.classList.add('contents');
		this.contents.innerHTML = markdown.toHTML(md);
		return this.contents;
	}
	scrollBar() {
		let bar = document.createElement('div');
		bar.classList.add('scrollbar');
		let up = document.createElement('a');
		let down = document.createElement('a');
		let resize = document.createElement('a');
		up.innerText = '↓';
		up.onclick = () => this.scrollUp(1);
		down.innerText = '↑';
		down.onclick = () => this.scrollDown(1);
		resize.innerText = '#';
		resize.onpointerdown = (e) => this.startResize(e);

		bar.append(down);
		bar.append(up);
		bar.append(resize);
		return bar;
	}

	setSize(newWidth, newHeight, endResize) {
		newWidth = xFit(newWidth, document.documentElement.clientWidth - emX);
		newHeight = yFit(newHeight, document.documentElement.clientHeight - 2 * emY);
		this.style.width = newWidth + 'px';
		this.style.height = newHeight + 'px';
		if (endResize) {
			this.width = newWidth;
			this.height = newHeight;
		}
	}

	startResize(event) {
		event = event || window.event;
		event.preventDefault();
		this.lastX = event.clientX;
		this.lastY = event.clientY;
		document.onpointerup = (e) => this.endResize(e);
		document.onpointermove = (e) => this.resize(e);
	}

	resize(event) {
		event = event || window.event;
		event.preventDefault();

		let newX = event.clientX,
			newY = event.clientY,
			newWidth = Math.max(
				this.minWidth,
				this.width + (newX - this.lastX)
			),
			newHeight = Math.max(
				this.minHeight,
				this.height + (newY - this.lastY)
			);

		this.setSize(newWidth, newHeight);
	}

	endResize(event) {
		this.setSize(
			parseInt(this.style.width),
			parseInt(this.style.height),
			true);
		document.onpointerup = null;
		document.onpointermove = null;
	}

	scrollDown(steps) { this.contents.scrollTop -= emY * steps; }
	scrollUp(steps) { this.contents.scrollTop += emY * steps; }

	show() {
		this.classList.remove('hidden');
		setActive(this);
		if (!this.style.left) {
			this.style.left = lastLeft + 'px';
			this.style.top = lastTop + 'px';
			lastLeft += emX * 2;
			lastTop += emY * 2;
		}

	}
	hide() {
		this.classList.add('hidden');
		let firstWin = document.querySelector('.window:not(.hidden)');
		if (firstWin) { setActive(firstWin); }
	}
}

customElements.define('win-', CLIWindow);

function makeDraggable(element) {
	element.querySelector('.titlebar').addEventListener('pointerdown', (e) =>
		startDragging(e, element));
	document.addEventListener('pointerup', (e) => stopDragging(e, element));
};

function startDragging(event, element) {
	event.preventDefault();
	maxZindex++;
	maxX = document.documentElement.clientWidth - element.clientWidth;
	maxY = document.documentElement.clientHeight - element.clientHeight;
	offsetX = event.clientX - element.getBoundingClientRect().left;
	offsetY = event.clientY - element.getBoundingClientRect().top;
	element.classList.add('dragging');
	element.dragFunction = (e) => dragElement(e, element);
	document.addEventListener('pointermove', element.dragFunction);
}

function dragElement(event, element) {
	event.preventDefault();
	let x = event.clientX - offsetX;
	let y = event.clientY - offsetY;
	element.style.left = xFit(x, maxX) + 'px';
	element.style.top = yFit(y, maxY) + 'px';
	setActive(element);
}

function setActive(aWindow) {
	maxZindex++;
	aWindow.style.zIndex = maxZindex;
	document.querySelectorAll('win-').forEach(w => w.classList.remove('active'));
	aWindow.classList.add('active');
}

function stopDragging(event, element) {
	element.classList.remove('dragging');
	document.removeEventListener('pointermove', element.dragFunction);
}

function xFit(number, max) {
	return Math.min(
		Math.max(
			Math.floor(number / emX) * emX,
			0
		),
		max
	);
};

function yFit(number, max) {
	return Math.min(
		Math.max(
			Math.floor(number / emY) * emY,
			emY
		),
		max
	);
};

window.addEventListener(
	'wheel',
	(e) => {
		let win = e.target.closest('win-');
		if (win) {
			e.preventDefault();
			if (e.deltaY < 0) {
				win.scrollDown(3);
			} else {
				win.scrollUp(3);
			}
		}
	},
	{ passive: false }
);

document.querySelectorAll('.menu .item').forEach(i => {
	i.onclick = () => {
		document.querySelector('#' + i.getAttribute('window')).show();
	};
});

document.querySelector('#about').show();
