import { FunctionComponent, useEffect, useRef, useState, useLayoutEffect } from 'react';
import { FiEdit2 } from 'react-icons/fi';
import { IoMdTrash } from 'react-icons/io';
import { styled } from 'styled-components';
import { createPortal } from 'react-dom';
import { CopyIcon } from '../Icons/CopyIcon';
import { CopyUrlIcon } from '../..';

export interface FloatingMenuProps {
  isOpen: boolean;
  onEdit?: React.MouseEventHandler<HTMLButtonElement> | undefined;
  onDuplicate?: React.MouseEventHandler<HTMLButtonElement> | undefined;
  onCopyUrl?: React.MouseEventHandler<HTMLButtonElement> | undefined;
  onDelete: React.MouseEventHandler<HTMLButtonElement> | undefined;
  onClose: () => void;
  isPublic?: boolean;
  anchorEl: HTMLButtonElement | null;
}

export const FloatingMenu: FunctionComponent<FloatingMenuProps> = ({
  isOpen,
  onEdit,
  onDuplicate,
  onCopyUrl,
  onDelete,
  onClose,
  isPublic,
  anchorEl
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!document.getElementById('floating-menu-portal')) {
      const container = document.createElement('div');
      container.id = 'floating-menu-portal';
      document.body.appendChild(container);
      setPortalContainer(container);
    } else {
      setPortalContainer(document.getElementById('floating-menu-portal'));
    }
  }, []);

  useLayoutEffect(() => {
    if (isOpen && anchorEl) {
      const updatePosition = () => {
        const rect = anchorEl.getBoundingClientRect();

        let top = rect.bottom + window.scrollY + 8;
        let left = rect.left + window.scrollX;

        const menuWidth = 120;
        if (left + menuWidth > window.innerWidth) {
          left = rect.right - menuWidth + window.scrollX;
        }

        setPosition({ top, left });
      };

      updatePosition();

      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);

      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isOpen, anchorEl]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | Event) {
      if (menuRef.current && event.target instanceof Node &&
        !menuRef.current.contains(event.target) &&
        anchorEl && !anchorEl.contains(event.target)) {
        onClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof Element) {
              if (node.getAttribute('role') === 'dialog' ||
                node.querySelector('[role="dialog"]') ||
                node.classList.contains('modal') ||
                node.querySelector('.modal')) {
                onClose();
              }
            }
          });
        });
      });

      observer.observe(document.body, { childList: true, subtree: true });

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
        observer.disconnect();
      };
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, anchorEl]);

  if (!isOpen || !portalContainer) return null;

  return createPortal(
    <MenuWrapper
      ref={menuRef}
      // position.left/top come from getBoundingClientRect() plus an edge-flip against
      // window.innerWidth — physical viewport pixel math, so "left" is kept intentionally.
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`
      }}
    >
      <MenuContent>
        {onEdit && (
          <MenuButton onClick={(e) => {
            onEdit(e);
            onClose();
          }}>
            <FiEdit2 size={16} />
            Edit
          </MenuButton>
        )}
        {onDuplicate && (
          <MenuButton onClick={(e) => {
            onDuplicate(e);
            onClose();
          }}>
            <CopyIcon color="#5F6368" />
            Duplicate
          </MenuButton>
        )}
        {onCopyUrl && isPublic && (
          <MenuButton onClick={(e) => {
            onCopyUrl(e);
            onClose();
          }}>
            <CopyUrlIcon size={18} />
            Copy link
          </MenuButton>
        )}
        <MenuButton onClick={(e) => {
          onDelete(e);
          onClose();
        }}>
          <IoMdTrash size={18} />
          Delete
        </MenuButton>
      </MenuContent>
    </MenuWrapper>,
    portalContainer
  );
};

const MenuWrapper = styled.div`
  position: absolute;
  z-index: 999999;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  border: 1px solid ${props => props.theme.colors.dark.mediumGrey};
`;

const MenuContent = styled.div`
  width: 120px;
  padding: 4px 0;
`;

const MenuButton = styled.button`
  width: 100%;
  padding: 8px 16px;
  text-align: start;
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  color: ${props => props.theme.colors.dark.darkGrey};
  font-size: 14px;

  &:hover {
    background: ${props => props.theme.colors.light.paleGrey};
    color: ${props => props.theme.colors.dark.black};
  }
`;
