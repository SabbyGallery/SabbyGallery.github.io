// Official Eleventy Plugins
const pluginNavigation = require("@11ty/eleventy-navigation");
const pluginRSS = require("@11ty/eleventy-plugin-rss");
const { EleventyHtmlBasePlugin } = require("@11ty/eleventy");

// markdown-it plugins
const markdownIt = require('markdown-it');
const markdownItAnchor = require('markdown-it-anchor');
const markdownItAttrs = require('markdown-it-attrs');
const markdownItFigures = require('markdown-it-image-figures');

// Other plugins
const { DateTime } = require("luxon");
const pluginToc = require("eleventy-plugin-toc");

const sabbyTimezone = "Australia/Melbourne";

module.exports = function(config) {

	// -------------------------------------------------------------------- //
	// Customised markdown library

	var md = markdownIt({html: true, breaks: true, linkify: true});
	md.use(markdownItAnchor);
	md.use(markdownItAttrs, {});
	md.use(markdownItFigures, {
		// lazy: true,
		// async: true,
		figcaption: 'alt'
	});
	
	config.setLibrary('md', md);

	// -------------------------------------------------------------------- //
	// Collections
	var current = new Date();
	current.setDate(current.getDate() - 1);

	config.addCollection("upcoming", (collection) => {
		return collection.getFilteredByTag('events').filter((item) => {
			return (item.data.date > current || item.data.endDate > current || item.data.upcomingNoDate == true) && item.data.calendarOnly != true;
		});
	});

	var dateThisMonth = new Date();
	dateThisMonth.setDate(1);// TODO check if a Date of 1 instead of 0 (last day of prev month) doesn't break calendar display of events on the first of the month

	var dateNextMonth = new Date();
	dateNextMonth.setMonth(dateNextMonth.getMonth() + 1);
	dateNextMonth.setDate(1);
	dateNextMonth.setHours(0);// if we don't compare dates from the start of the day when the site is rebuilt later in the day events on the first day may not appear

	config.addCollection('thisMonth', (collection) => {
		const currentMonth = current.getMonth();
		const year = current.getFullYear();
		var eventList = collection.getFilteredByTag('events').filter((item) => {
			if (!item.data.date) return false;

			const itemMonth = item.data.date.getMonth();

			if (itemMonth != currentMonth) return false;

			return item.data.date > dateThisMonth && item.data.date < dateNextMonth;
		});

		// Add in co-working and table flip events into the current month so they can be shown in the calendar
		var currentMonthObject = collection.getFilteredByGlob(`src/months/${year}/${currentMonth+1}.md`);
		if(currentMonthObject.length > 0)
		{// make sure current month object exists so we don't break the build if it's not present
			for(var i = 0; i < currentMonthObject[0].data.openingHours.length; i++)
			{
				var openingHours = { data: {title: "Opening Hours", link: "/events/opening-hours/"}};
				openingHours.data.date = new Date(`${year}-${String(currentMonth+1).padStart(2,'0')}-${String(currentMonthObject[0].data.openingHours[i]).padStart(2,'0')}T12:00:00+11:00`);
				eventList.push(openingHours);
			}

			for(var i = 0; i < currentMonthObject[0].data.tableFlip.length; i++)
			{
				var tableFlip = { data: {title: "Table Flip", link: "/events/tableflip/"}};
				tableFlip.data.date = new Date(`${year}-${String(currentMonth+1).padStart(2,'0')}-${String(currentMonthObject[0].data.tableFlip[i]).padStart(2,'0')}T18:00:00+11:00`);
				eventList.push(tableFlip);
			}
		}
		return eventList;
	});

	config.addCollection('nextMonth', (collection) => {
		const nextMonth = dateNextMonth.getMonth();
		const year = dateNextMonth.getFullYear();
		var eventList = collection.getFilteredByTag('events').filter((item) => {
			if (!item.data.date) return false;

			const itemMonth = item.data.date.getMonth();

			if (itemMonth != nextMonth) return false;

			return item.data.date > dateNextMonth;
		});

		var nextMonthObject = collection.getFilteredByGlob(`src/months/${year}/${nextMonth+1}.md`);
		if(nextMonthObject.length > 0)
		{// make sure next month object exists so we don't break the build if it's not present
			for(var i = 0; i < nextMonthObject[0].data.openingHours.length; i++)
			{
				var openingHours = { data: {title: "Opening Hours", link: "/events/opening-hours/"}};
				openingHours.data.date = new Date(`${year}-${String(nextMonth+1).padStart(2,'0')}-${String(nextMonthObject[0].data.openingHours[i]).padStart(2,'0')}T12:00:00+11:00`);
				eventList.push(openingHours);
			}

			for(var i = 0; i < nextMonthObject[0].data.tableFlip.length; i++)
			{
				var tableFlip = { data: {title: "Table Flip", link: "/events/tableflip/"}};
				tableFlip.data.date = new Date(`${year}-${String(nextMonth+1).padStart(2,'0')}-${String(nextMonthObject[0].data.tableFlip[i]).padStart(2,'0')}T18:00:00+11:00`);
				eventList.push(tableFlip);
			}
		}
		return eventList;
	});

	config.addCollection('thisMonthDayStates', (collection) => {
		const currentMonth = current.getMonth();
		var currMonthDateStates = {};
		var currentMonthObject = collection.getFilteredByGlob(`src/months/${current.getFullYear()}/${currentMonth+1}.md`);
		if(currentMonthObject.length > 0)
		{
			for(var i = 0; i < currentMonthObject[0].data.openingHours.length; i++)
				currMonthDateStates[currentMonthObject[0].data.openingHours[i]] = true;
			if(currentMonthObject[0].data.closed)
			{
				for(var i = 0; i < currentMonthObject[0].data.closed.length; i++)
					currMonthDateStates[currentMonthObject[0].data.closed[i]] = false;
			}
		}
		return currMonthDateStates;
	});

	config.addCollection('nextMonthDayStates', (collection) => {
		const nextMonth = dateNextMonth.getMonth();
		var nextMonthDateStates = {};
		var nextMonthObject = collection.getFilteredByGlob(`src/months/${dateNextMonth.getFullYear()}/${nextMonth+1}.md`);
		if(nextMonthObject.length > 0)
		{
			for(var i = 0; i < nextMonthObject[0].data.openingHours.length; i++)
				nextMonthDateStates[nextMonthObject[0].data.openingHours[i]] = true;
			if(nextMonthObject[0].data.closed)
			{
				for(var i = 0; i < nextMonthObject[0].data.closed.length; i++)
					nextMonthDateStates[nextMonthObject[0].data.closed[i]] = false;
			}
		}
		return nextMonthDateStates;
	});

	config.addCollection("past", (collection) => {
		return collection.getFilteredByTag('events').filter((item) => {
			return item.data.date < current && item.data.calendarOnly != true;
		});
	});

	config.addCollection("recurring", (collection) => {
		var recurringEvents = collection.getFilteredByTag('events').filter((item) => {
			return item.data.date == undefined && item.data.hidden == undefined && item.data.upcomingNoDate == undefined && item.data.recurring == true;
		});
		return recurringEvents.sort((a, b) => {
			return (a.data.order || 0) - (b.data.order || 0);
		  });
	});

	config.addCollection("expressionsOfInterest", (collection) => {
		return collection.getFilteredByTag('events').filter((item) => {
			return item.data.date == undefined && item.data.hidden == undefined && item.data.upcomingNoDate == undefined && item.data.recurring == undefined;
		})
	});

	config.addCollection("pastByYear", (collection) => {
		const pastPosts = collection.getFilteredByTag('events').reverse().filter((item) => {
			return item.data.date < current && item.data.calendarOnly != true;
		});
		const years = pastPosts.map(post => post.date.getFullYear());
		const uniqueYears = [...new Set(years)];

		const postsByYear = uniqueYears.reduce((prev, year) => {
			const filteredPosts = pastPosts.filter(post => post.date.getFullYear() === year);

			return [
				...prev,
				[year, filteredPosts]
			];
		}, []);

		return postsByYear;
	});

	config.addCollection("board", (collection) => {
		return collection.getFilteredByTag('people').filter((person) =>{
			return (person.data.board != null)
		});
	});

	// -------------------------------------------------------------------- //
	// Filters

	// Filter: Readable Date. Converts DateObject to "01 Jul 2023"
	config.addFilter('readableDate', (dateObj) => {
		return DateTime.fromJSDate(dateObj).toFormat("dd LLL yyyy");
	});

	config.addFilter('readableTime', (dateObj, timeZone = sabbyTimezone) => {
		const formatter = Intl.DateTimeFormat('en-US', {
			timeZone: timeZone,
			hour: 'numeric',
			minute: 'numeric',
			hour12: true
		});
		
		// Extract parts to construct to format date manually so we don't have a space between the time and am/pm
		const parts = formatter.formatToParts(dateObj);
		const p = Object.fromEntries(parts.map(part => [part.type, part.value]));

		if(dateObj.getMinutes() === 0)
			return `${p.hour}${p.dayPeriod}`;
		else
			return `${p.hour}:${p.minute}${p.dayPeriod}`;
	});

	config.addFilter('shortDate', (dateObj) => {
		return DateTime.fromJSDate(dateObj).toFormat("dd LLL");
	});

	config.addFilter('dateToRfc822WithTimezone', function(dateObj, timeZone = sabbyTimezone) {
		// Format the base date according to RFC 822 requirements
		const formatter = new Intl.DateTimeFormat('en-US', {
			timeZone: timeZone,
			weekday: 'short',
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		});

		// Extract the parts to construct the canonical structure manually 
		const parts = formatter.formatToParts(dateObj);
		const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
	  
		// Calculate the numeric timezone offset for the chosen target timezone
		const tzFormatter = new Intl.DateTimeFormat('en-US', {
		  timeZone: timeZone,
		  timeZoneName: 'longOffset'
		});
		const tzParts = tzFormatter.formatToParts(dateObj);
		const gmtOffset = tzParts.find(part => part.type === 'timeZoneName').value; // e.g., "GMT+05:30" or "GMT-08:00"
		
		// Convert "GMT+05:30" to "+0530" for RFC 822 compliance
		let offsetStr = '+0000';
		if (gmtOffset !== 'GMT') {
		  offsetStr = gmtOffset.replace('GMT', '').replace(':', '');
		}
		return `${p.weekday}, ${p.day} ${p.month} ${p.year} ${p.hour}:${p.minute}:${p.second} ${offsetStr}`;
	});

	// Filter: Markdown
	config.addFilter('md', (content) => md.render(content));

	// -------------------------------------------------------------------- //
	// CALENDAR BUSINESS

	config.addNunjucksGlobal('isOpen', () => {
		const today = new Date();
		const date2026Break = new Date(`2026-12-21T09:00:00+11:00`);
		const date2027Return = new Date(`2027-01-08T09:00:00+11:00`);
		if(today < date2026Break || today > date2027Return)
			return true;
		else
			return false;
	});

	config.addNunjucksGlobal('isSameDay', (dateObj, year, month, day, timeZone = sabbyTimezone) => {
		// map timezone to gmt offset
		const parts = new Intl.DateTimeFormat("en-AU", {
			timeZone: timeZone,
			timeZoneName: "longOffset",
		}).formatToParts(dateObj);
		const offsetText = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
		const match = offsetText.match(/GMT([+-])(\d{2}):(\d{2})/);
		const hours = Number(match[2]);
		const minutes = Number(match[3]);
		
		// compare dateObject to calendar date returning true if same
		const calendarDate = new Date(`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}T11:00:00${match[1]}${hours}:${String(minutes).padStart(2,'0')}`);
		const formatter = new Intl.DateTimeFormat('en-CA', {
			timeZone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		});
		return formatter.format(dateObj) === formatter.format(calendarDate);
	});

	config.addNunjucksGlobal("getDate", (dateObj) => dateObj.getDate());
	config.addNunjucksGlobal("getMonth", (dateObj) => dateObj.getMonth());

	// Nunjucks Globals
	let now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth();
	const nextMonth = new Date(currentYear, currentMonth + 1, 1).getMonth();
	const nextYear =  new Date(currentYear, currentMonth + 1, 1).getFullYear();

	// Collect data for *this month* and *next month*
	const prevMonthLastDate = new Date(currentYear, currentMonth, 0).getDate();
	const currMonthLastDate = new Date(currentYear, currentMonth + 1, 0).getDate();
	const nextMonthLastDate = new Date(currentYear, currentMonth + 2, 0).getDate();

	let currFirstWeekday = new Date(currentYear, currentMonth, 1).getDay();
	const currLastWeekday  = new Date(currentYear, currentMonth + 1, 0).getDay();
	let nextFirstWeekday = new Date(currentYear, currentMonth + 1, 1).getDay();
	const nextLastWeekday  = new Date(currentYear, currentMonth + 2, 0).getDay();

	const currMonthDays = [...Array(currMonthLastDate)].map((_, i) => i + 1);
	const nextMonthDays = [...Array(nextMonthLastDate)].map((_, i) => i + 1);

	currFirstWeekday = (currFirstWeekday != 0) ? currFirstWeekday : 7;// Handle current month starting on a Sunday
	nextFirstWeekday = (nextFirstWeekday != 0) ? nextFirstWeekday : 7;// Handle next month starting on a Sunday
	const prevMonthPeek = [...Array(currFirstWeekday - 1)].map((_, i) => prevMonthLastDate - i).reverse();
	const currMonthPeek = [...Array(nextFirstWeekday - 1)].map((_, i) => currMonthLastDate - i).reverse();
	const nextMonthPeek = (currLastWeekday > 0) ? [...Array(7 - currLastWeekday)].map((_, i) => i + 1) : [];
	const afterMonthPeek = (nextLastWeekday > 0) ? [...Array(7 - nextLastWeekday)].map((_, i) => i + 1) : [];

	const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

	const currMonthName = `${monthNames[currentMonth]} ${dateThisMonth.getYear() + 1900}`;
	const nextMonthName = `${monthNames[nextMonth]} ${dateNextMonth.getYear() + 1900}`;

	config.addNunjucksGlobal('currYear', currentYear);
	config.addNunjucksGlobal('nextYear', nextYear);
	config.addNunjucksGlobal('currMonthName', currMonthName);
	config.addNunjucksGlobal('nextMonthName', nextMonthName);
	config.addNunjucksGlobal('currMonth',      currentMonth);
	config.addNunjucksGlobal('nextMonth',      nextMonth);
	config.addNunjucksGlobal('currMonthDays',  currMonthDays);
	config.addNunjucksGlobal('nextMonthDays',  nextMonthDays);
	config.addNunjucksGlobal('prevMonthPeek',  prevMonthPeek);
	config.addNunjucksGlobal('currMonthPeek',  currMonthPeek);
	config.addNunjucksGlobal('nextMonthPeek',  nextMonthPeek);
	config.addNunjucksGlobal('afterMonthPeek', afterMonthPeek);

	// -------------------------------------------------------------------- //
	// Plugins
	config.addPlugin(EleventyHtmlBasePlugin);
	config.addPlugin(pluginNavigation);
	config.addPlugin(pluginRSS);
	config.addPlugin(pluginToc, {
		tags: ["h2", "h3", "h4", "h5", "h6"],
		wrapper: "div",
	});

	// Passthrough
	config.addPassthroughCopy({"src/_": "."});
	config.addPassthroughCopy("src/img");

	// Set parsing option to look for excerpts '---'
	config.setFrontMatterParsingOptions({excerpt: true})

	// -------------------------------------------------------------------- //
	// Return config options
	return {
		markdownTemplateEngine: 'njk',
		dir: {
			input: "src",
			data: "_includes/_data",
			output: "build"
		}
	}

}