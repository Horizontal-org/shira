import { FunctionComponent, useState } from "react";
import styled from 'styled-components'
import { useTranslation } from 'react-i18next'
import { DynamicContent } from "./styles/ContentStyles"

import Reply from './icons/Reply'
import Forward from './icons/Forward'
import DoubleDownChevron from './icons/DoubleDownChevron'
import DoubleUpChevron from './icons/DoubleUpChevron'
import Cloud from './icons/Cloud'
import Download from './icons/Download'
import { RightActions } from "./components/RightActions";
import { OutlookAttachmentElement, OutlookCustomElements } from "..";
import { Sender } from "./components/Sender";
import { Attachment } from "../Attachment";
import { sanitizeEmailHtml } from "../../components/sanitizeEmailHtml";

interface Props {
  content: HTMLElement;
  senderName: OutlookCustomElements;
  senderEmail: OutlookCustomElements;
  attachments: OutlookAttachmentElement[],
}

export const EmailContent: FunctionComponent<Props> = ({
  content,
  senderName,
  senderEmail,
  attachments
}) => {
  const { t } = useTranslation('shira-ui')
  const [showAllAttachments, setShowAllAttachments] = useState(false)

  const getShowAllAttachmentsMessage = () => {
    if (!showAllAttachments) {
      return "Show all"
    }
    return ""
  }
  const getAttachmentSize = () => {
    const size = attachments.length * 537 
    if (size < 1000) {
      return `${size} KB`
    }
    return `${Math.floor(size/1000)} MB`
  }
  return (
    <WhiteContent>
      <TopBar>
        <Sender
          senderName={senderName}
          senderEmail={senderEmail}
        />
        <div></div>
        <RightActions />
      </TopBar>
      <Attachments>
        { attachments && attachments.length > 0 && 
            attachments.slice(0, showAllAttachments ? attachments.length : 4)
              .sort((a, b) => parseInt(a.position) - parseInt(b.position))
              .map((a, i) => (
              <Attachment 
                explanationPosition={a.explanationPosition}
                type={a.fileType}
                name={a.name}
                key={i}
              />
        )) }
        { attachments && attachments.length > 3 && 
          <AttachmentActionContainer > 
            <AttachmentAction onClick={() => setShowAllAttachments(!showAllAttachments)}> <IconWrapper>{showAllAttachments ? <DoubleDownChevron/> : <DoubleUpChevron/>}</IconWrapper> {getShowAllAttachmentsMessage()} {attachments.length} attachments ({getAttachmentSize()})</AttachmentAction> 
            <AttachmentAction><IconWrapper><Cloud/></IconWrapper>Save all to OneDrive</AttachmentAction>
            <AttachmentAction><IconWrapper><Download/></IconWrapper>Download all</AttachmentAction>
          </AttachmentActionContainer>
        }
        </Attachments>
      <DynamicContent
        onClick={(event) => {
          const link = (event.target as Element).closest('a, button[href]')
          if (link) event.preventDefault()
        }}
        onContextMenu={(event) => {
          const link = (event.target as Element).closest('a, button[href]')
          if (link) event.preventDefault()
        }}
        dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(content?.outerHTML ?? '') }}
      />
      <BottomBar>
        <BottomButton>
          <Reply />
          <span>{t('outlook.reply')}</span>
        </BottomButton>
        <BottomButton>
          <Forward />
          <span>{t('outlook.forward')}</span>
        </BottomButton>
      </BottomBar>
    </WhiteContent>
  )
}

const IconWrapper = styled.span`
  margin-right: 0.5rem;
`

const WhiteContent = styled.div`
  padding: 10px 12px 12px 12px;
  margin: 8px 0;
  width: 100%;
  background: #fff;
  box-sizing: border-box;
  border-radius: 4px;
  box-shadow: 0 0 2px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.14);  

  @media(max-width: ${props => props.theme.breakpoints.xs}) {
    background: #fff;
    box-sizing: border-box;
    border-radius: none;
    box-shadow: none;  
  }
`

const Attachments = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 34px;
  margin-inline-end: 16px;
  margin-bottom: 0;
  margin-inline-start: 50px;
`
const AttachmentActionContainer = styled.div`
  display: flex;
  width: 100%;
  color: #666;
  gap: 1rem;
  cursor: pointer;
  user-select: none;
  align-items: center;
`
const AttachmentAction = styled.span`
  font-size: 12px;
`

const TopBar = styled.div`
  display: flex;
  justify-content: space-between;
`

const BottomBar = styled.div`
  margin-top: 12px;
  margin-inline-end: 16px;
  margin-bottom: 0;
  margin-inline-start: 48px;
  display: flex;
  font-weight: 400;
  gap: 4px;  
`

const BottomButton = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 0 12px;
  margin-top: 4px;
  height: 28px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
  cursor: pointer;

  &:hover {
    color: #0C3B5E;
    background: #f5f5f5;
  }
`
