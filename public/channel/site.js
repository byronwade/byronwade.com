const dialog = document.querySelector("dialog");
const screenBox = dialog.querySelector(".screen");
const heading = dialog.querySelector("h2");
let scrollY = 0;

function lockPage() {
	scrollY = window.scrollY;
	document.body.style.top = `-${scrollY}px`;
	document.body.classList.add("locked");
}

function unlockPage() {
	document.body.classList.remove("locked");
	document.body.style.top = "";
	window.scrollTo(0, scrollY);
}

if (dialog.showModal) {
	for (const link of document.querySelectorAll(".video")) {
		link.addEventListener("click", (event) => {
			if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			const frame = document.createElement("iframe");
			heading.textContent = link.querySelector("h3").textContent;
			frame.title = heading.textContent;
			frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
			frame.src = "https://www.youtube-nocookie.com/embed/" + link.dataset.id + "?autoplay=1&rel=0";
			dialog.querySelector("a").href = "https://www.youtube.com/watch?v=" + link.dataset.id;
			screenBox.replaceChildren(frame);
			lockPage();
			dialog.showModal();
		});
	}
	dialog.querySelector("button").addEventListener("click", () => dialog.close());
	dialog.addEventListener("close", () => {
		screenBox.replaceChildren();
		unlockPage();
	});
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});
}
