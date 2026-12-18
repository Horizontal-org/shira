import { FunctionComponent, useRef, useState } from "react";
import { Body1, Button, defaultTheme, styled } from "@horizontal-org/shira-ui";
import { useTranslation } from "react-i18next";
import { shallow } from "zustand/shallow";
import { useStore } from "../../store";
import { ViewPlansModal } from "../modals/ViewPlansModal";

export const PlanUpgradeSidebar: FunctionComponent = () => {
  const { t } = useTranslation();
  const [isViewPlansModalOpen, setIsViewPlansModalOpen] = useState(false);
  const upgradeButtonRef = useRef<HTMLButtonElement>(null);
  const subscription = useStore((state) => state.subscription, shallow);

  const closePlansModal = () => {
    setIsViewPlansModalOpen(false);
    upgradeButtonRef.current?.blur();
  };

  if (subscription?.type?.toLowerCase().trim() !== "starter") return null;

  return (
    <>
      <Card>
        <Message>{t("dashboard.upgrade_message")}</Message>
        <UpgradeButton
          id="upgrade-to-pro-button"
        ref={upgradeButtonRef}
          text={t("dashboard.upgrade")}
          color={defaultTheme.colors.green7}
          size="sm"
          onClick={() => setIsViewPlansModalOpen(true)}
        />
      </Card>
      <ViewPlansModal
        isModalOpen={isViewPlansModalOpen}
        onClose={closePlansModal}
        organizationId={subscription?.organizationId}
      />
    </>
  );
};

const Card = styled.div`
  margin: 0 18px 20px;
  padding: 16px;
  border: 1px solid ${(props) => props.theme.colors.light.white};
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: none;
  }
`;

const Message = styled(Body1)`
  color: ${(props) => props.theme.colors.light.white};
`;

const UpgradeButton = styled(Button)`
  width: 100%;
  justify-content: center;
`;
