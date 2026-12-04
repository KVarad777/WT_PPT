import { DioramaCanvas } from './DioramaCanvas';
import { ClientEntities } from './ClientEntities';
import { EdgeEntities } from './EdgeEntities';
import { BackendFactory } from './BackendFactory';
import { DataEntities } from './DataEntities';
import { ExternalAndPlatform } from './ExternalAndPlatform';
import { PacketTubesAndActors } from './PacketTubesAndActors';
import { AnnotationsOverlay } from './AnnotationsOverlay';

export function DioramaStage() {
  return (
    <DioramaCanvas>
      <ClientEntities />
      <EdgeEntities />
      <BackendFactory />
      <DataEntities />
      <ExternalAndPlatform />
      <PacketTubesAndActors />
      <AnnotationsOverlay />
    </DioramaCanvas>
  );
}

export default DioramaStage;
