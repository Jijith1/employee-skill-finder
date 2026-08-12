export default function Footer() {
  return (
    <footer className="border-t bg-background px-6 py-4 text-center text-sm text-muted-foreground">
      © {new Date().getFullYear()} SkillMatch. All rights reserved.
    </footer>
  );
}