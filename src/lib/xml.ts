const XML_SPECIAL = /[&<>"']/g;

const XML_ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&apos;",
};

/** Text made safe for an XML element or attribute value. */
export function escapeXml(value: string): string {
	return value.replace(XML_SPECIAL, (character) => XML_ENTITIES[character] ?? character);
}
