/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Restore the saved theme before first paint under the console's same-origin script policy.
*/
if (localStorage.getItem("theme") === "light") document.documentElement.classList.remove("dark");
