import { PageHeader } from "../components/DesignSystem";
import AccountSecuritySettings from "../components/AccountSecuritySettings";
import PreferenceSettings from "../components/PreferenceSettings";

export default function UserSettings() {
  return (
    <>
      <PageHeader title="My Settings" description="Manage your personal information, security, notifications, and appearance"/>
      <AccountSecuritySettings/>
      <section className="settings-section">
        <PreferenceSettings/>
      </section>
    </>
  );
}
