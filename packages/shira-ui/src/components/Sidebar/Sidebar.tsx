import React, { useState } from 'react';
import styled from 'styled-components';
import { Logo, MenuIcon } from '../Icons';
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const bottomMenuLabels = ['Settings', 'Support', 'Log out'];

interface SidebarMenuItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  position?: 'bottom';
}

export interface SidebarProps {
  menuItems: SidebarMenuItem[];
  selectedItemLabel?: string;
  onClose?: () => void;
  onCollapse: (collapsed: boolean) => void;
  footerContent?: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({ menuItems, onClose, onCollapse, selectedItemLabel, footerContent }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isFooterContentVisible, setIsFooterContentVisible] = useState(true);

  const isBottomMenuItem = (item: SidebarMenuItem) =>
    item.position === 'bottom' || bottomMenuLabels.includes(item.label);

  const topMenuItems = menuItems.filter(item => !isBottomMenuItem(item));
  const bottomMenuItems = menuItems.filter(isBottomMenuItem);

  const toggleCollapse = () => {
    const nextCollapsed = !isCollapsed;
    setIsCollapsed(nextCollapsed);
    onCollapse(nextCollapsed);

    if (nextCollapsed) {
      setIsFooterContentVisible(false);
    } else {
      window.setTimeout(() => setIsFooterContentVisible(true), 250);
    }
  };

  return (
    <>
      {/* Mobile Menu Icon */}
      <MobileMenuIcon onClick={onClose}>
        <MenuIcon />
      </MobileMenuIcon>

      {/* Sidebar */}
      <Wrapper>
        <SidebarContainer $isCollapsed={isCollapsed}>
          <LogoContainer>
            <Logo />
          </LogoContainer>

          <MenuContainer>
            <MainMenu>
              {topMenuItems.map((item, index) => (
                <MenuItem
                  key={index}
                  onClick={item.onClick}
                  isSelected={selectedItemLabel === item.label}
                >
                  <IconContainer>{item.icon}</IconContainer>
                  {!isCollapsed && <Label>{item.label}</Label>}
                </MenuItem>
              ))}
            </MainMenu>

            <BottomMenu>
              {!isCollapsed && isFooterContentVisible && footerContent}
              {bottomMenuItems.map((item, index) => (
                <MenuItem
                  key={index}
                  onClick={item.onClick}
                  isSelected={selectedItemLabel === item.label}
                >
                  <IconContainer>{item.icon}</IconContainer>
                  {!isCollapsed && <Label>{item.label}</Label>}
                </MenuItem>
              ))}
            </BottomMenu>
          </MenuContainer>
        </SidebarContainer>

        <CollapseContainer onClick={toggleCollapse}>
          <CollapseButton>
            {/* This icon is state-driven (isCollapsed), not a fixed directional icon: it
                already alternates between the two chevrons to point at the sidebar's edge.
                Mirroring both under RTL is still correct — the sidebar itself ends up
                anchored on the opposite edge, so both "points toward edge to collapse" /
                "points away from edge to expand" meanings flip along with it. */}
            {isCollapsed ? <FiChevronRight color='#333030' size={20} data-mirror-rtl /> : <FiChevronLeft color='#333030' size={20} data-mirror-rtl />}
          </CollapseButton>
        </CollapseContainer>
      </Wrapper>
    </>
  );
};

const MobileMenuIcon = styled.div`
  display: none;
  padding: 10px;
  cursor: pointer;

  @media (max-width: ${props => props.theme.breakpoints.sm}) {
    display: flex;
    align-items: center;
    color: ${props => props.theme.secondary.veryDark};
  }
`;

const Wrapper = styled.div`
    position: fixed;
    inset-inline-start: 0;
    top: 0;
    display: flex;
`

const SidebarContainer = styled.div<{ $isCollapsed: boolean }>`
  height: 100vh;
  width: ${props => props.$isCollapsed ? '80px' : '228px'};
  background: ${props => props.theme.colors.dark.black};
  transition: width 0.3s ease;
  color: ${props => props.theme.colors.light.white};

  @media (max-width: ${props => props.theme.breakpoints.sm}) {
    display: none;
  }

  @media (max-width: ${props => props.theme.breakpoints.md}) {
    width: 80px;
  }
`;

const CollapseContainer = styled.div`
    background-color: ${props => props.theme.colors.green3};
    display: flex;
    align-items: center;
    cursor: pointer;
`

const LogoContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
`;

const CollapseButton = styled.button`
  background: none;
  border: none;
  color: ${props => props.theme.colors.light.white};
  cursor: pointer;
  padding: 8px;

  @media (max-width: ${props => props.theme.breakpoints.md}) {
    display: none;
  }
`;

const MenuContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: calc(100% - 80px); // Subtract logo container height
`;

const MainMenu = styled.div`
  padding: 20px 0;
  flex-grow: 1;
`;

const BottomMenu = styled.div`
  padding: 20px 0;
`;

const MenuItem = styled.div<{ isSelected?: boolean }>`
  display: flex;
  align-items: center;
  padding: 12px 26px;
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: ${props => props.theme.colors.dark.darkGrey};
  }

  ${props => props.isSelected && `
    background: ${props.theme.colors.green3};
    color: ${props.theme.colors.dark.black};

    > div {
        color: ${props.theme.colors.dark.black};

      > svg {
        color: inherit;
      }
    }

    &:hover {
      background-color: ${props => props.theme.colors.dark.darkGrey};
      color: white;

      > div {
        color: white;

        > svg {
          color: inherit;
        }
      }
    }
  `}
`;

const IconContainer = styled.div`
  width: 24px;
  height: 24px;
  margin-inline-end: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Label = styled.span`
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  @media (max-width: ${props => props.theme.breakpoints.md}) {
    display: none;
  }
`;
