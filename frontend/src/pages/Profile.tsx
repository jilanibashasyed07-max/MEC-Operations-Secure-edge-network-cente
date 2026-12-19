import { PageHeader } from "../components/DesignSystem";
import AccountSecuritySettings from "../components/AccountSecuritySettings";

export default function Profile() {
  return (
    <>
      <PageHeader title="Profile and Password" description="Manage your account information and credentials"/>
      <AccountSecuritySettings/>
    </>
  );
}
