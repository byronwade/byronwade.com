import { HomeBlog, HomeHero, HomeLeaksAndLogic, HomeProjects } from "@/components/home";
import { SiteShell } from "@/components/layout/site-shell";

export default function HomePage() {
	return (
		<SiteShell profile="showcase">
			<HomeHero />
			<HomeLeaksAndLogic />
			<HomeProjects />
			<HomeBlog />
		</SiteShell>
	);
}
