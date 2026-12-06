import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { BRAND } from "@/config/brand";
import { ROLE_PAGES, SITE } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-navy-800 bg-navy-950">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo size={24} />
          <p className="max-w-xs text-sm leading-relaxed text-mist-400">
            AI mock interviews for freshers. Practise out loud, get specific feedback, and walk in prepared.
          </p>
        </div>
        <nav aria-label="Interview practice by role" className="space-y-3 text-sm">
          <h2 className="font-display font-semibold text-white">Practise by role</h2>
          <ul className="space-y-2 text-mist-400">
            {ROLE_PAGES.map((r) => (
              <li key={r.slug}>
                <Link href={`/interview-practice/${r.slug}`} className="hover:text-white">
                  {r.name} interview
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Product" className="space-y-3 text-sm">
          <h2 className="font-display font-semibold text-white">Product</h2>
          <ul className="space-y-2 text-mist-400">
            <li><Link href="/#how-it-works" className="hover:text-white">How it works</Link></li>
            <li><Link href="/#features" className="hover:text-white">Feedback</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link href="/for-colleges" className="hover:text-white">For colleges</Link></li>
            <li><Link href="/#faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/signin" className="hover:text-white">Sign in</Link></li>
          </ul>
        </nav>
        <nav aria-label="Legal" className="space-y-3 text-sm">
          <h2 className="font-display font-semibold text-white">Company</h2>
          <ul className="space-y-2 text-mist-400">
            <li><Link href="/privacy" className="hover:text-white">Privacy policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of use</Link></li>
            {SITE.supportEmail ? (
              <li><a href={`mailto:${SITE.supportEmail}`} className="hover:text-white">Contact</a></li>
            ) : null}
          </ul>
        </nav>
      </div>
      <div className="border-t border-navy-800 py-6 text-center text-xs text-mist-500">
        © {BRAND.name}. {BRAND.tagline}
      </div>
    </footer>
  );
}
