import { FunctionComponent } from "react";
import styled from "styled-components";
import { apparentlyRandomFilesize, normalizeFilename } from "../../../../../../utils/attachmentUtils.ts"

import { BlurredPDF } from "../BlurredPDF"

interface Props {
  name: string,
  explanationPosition?: string
}

// used to set colour of attachment folder icon
const getColor = (name: string) => {
    const lower = normalizeFilename(name)
    if (lower.endsWith(".docx")) { return { main: "#2E6AC5", highlight: "#84A7DC" }}
    if (lower.endsWith(".odt")) { return { main: "#027EB5", highlight: "#66B1D3"}}
    if (lower.endsWith(".xlsx")) { return { main: "#228D51", highlight: "#7ABB97"}}
    return { main: "#6C757A", highlight: "#ACB1B3" }
}

const getExtension = (name: string) => {
    const lower = normalizeFilename(name)
    const i = lower.lastIndexOf(".")
    if (i <= 0) {
        return ""
    }
    const ext = lower.slice(i+1).toLowerCase()
    return ext.toUpperCase()
}

const getIcon = (name: string) => {
    const lower = normalizeFilename(name)
    const ext = getExtension(lower).toLowerCase()
    if (ext == "docx") { return "W" }
    if (ext == "xlsx") { return "X" }
    if (ext == "html") { return "HTM" }
    if (ext == "jpeg") { return "JPG" }
    return ext.toUpperCase()
}

// TODO (2026-09-22): for xlsx and word - get icon; all others, return three letter extension
// NOTE: jpeg jpg heic etc html

export const Attachment: FunctionComponent<Props> = ({ name, explanationPosition }) => {
  const colorPair = getColor(name)
  return (
    <Wrapper>
      {getExtension(name) === "PDF" ? <BlurredPDF name={name} explanationPosition={explanationPosition}/>
        :
      <Card data-explanation={explanationPosition}>
        <IconInfoWrapper>
          <FileIcon>
            <AttachmentFolder bgColor={colorPair.main}>
              <AttachmentFolderType smaller={getIcon(name).length > 3}>{getIcon(name)}</AttachmentFolderType>
            </AttachmentFolder>
            <FoldedCorner color={colorPair.highlight} />
          </FileIcon>
          <InfoContainer>
            <Filename>
              {name}
            </Filename>
            <MetadataContainer>
                <span>{apparentlyRandomFilesize(name)} kB</span>
                <CenterDot>·</CenterDot>
                <span>{getExtension(name)}</span>
            </MetadataContainer>
          </InfoContainer>
        </IconInfoWrapper>
        <span>00:00</span>
      </Card>
      }
    </Wrapper>
  )
}

// TODO (alex 2026-09-23): need to source + add 'whatsapp forward button' (two rightward oriented bendy arrows) that appears in caro's screenshots

const FileIcon = styled.div`
  position: relative;
  flex: 0 0 26px;
  width: 26px;
  height: 30px;
  direction: ltr;
`

const FoldedCorner = styled.div<{color: string}>`
  position: absolute;
  top: 0;
  right: 0;
  width: 9px;
  height: 9px;
  background: ${props => props.color};
  clip-path: polygon(0 0, 0 100%, 100% 100%);
`

const MetadataContainer = styled.div`
  display: flex;
  font-size: 13px;
  color: gray;
  gap: 4px;
`
const CenterDot = styled.span`
  font-size: 16px;
  margin-top: -2px;
  font-weight: bold;
`
const IconInfoWrapper = styled.div`
  display: flex;
  direction: ltr;
  gap: 8px;
  width: 232px;
  max-width: 100%;
`

const InfoContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
`

const Filename = styled.div`
  width: 192px;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  color: #333;
  font-size: 14px;
`
const AttachmentFolder = styled("div")<{bgColor: string}>`
  display: flex;
  align-items: end;
  justify-content: center;
  width: 26px;
  height: 30px;
  background: ${props => props.bgColor};
  border-radius: 0.25rem;
  clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%);
`

const AttachmentFolderType = styled("div")<{smaller: boolean}>`
  font-weight: bold;
  align-items: end;
  color: white;
  font-size: ${props => props.smaller ? "10" : "11"}px;
  padding-bottom: 0.15rem;
`

const Wrapper = styled.div`
  width: 100%;
  display: flex;
  flex-grow: 1;
`

const Card = styled.div`
  float: left;
  background: #fff !important;
  border-radius: 7.5px;
  padding: 6px 7px 8px 9px;
  box-shadow: 0 1px 0.5px rgba(11,20,26, .13);
  margin: 2px 0; 

  > div {
    cursor: pointer;
    background: #f5f6f6;
    border-radius: 7.5px;
    padding: 8px;
    display: flex;
    align-items: center;
  }

  > span {
    font-size: 9px;
    color: #667781;
    float: right;
    padding-top: 2px;
    font-weight: 200;
    margin-bottom: -2px;
  }
`
