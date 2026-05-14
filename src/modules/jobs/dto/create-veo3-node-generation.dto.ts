import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export type VeoReferenceImageInput = string | {
  url?: string;
  mediaUrl?: string;
  imageUrl?: string;
  mediaId?: string;
  providerMediaId?: string;
  providerRequestId?: string;
  cropCoordinates?: {
    top?: number;
    left?: number;
    bottom?: number;
    right?: number;
  };
  runtimeSourceKey?: string;
  runtimePrincipalEmail?: string;
  browserId?: string;
  runtime?: {
    runtimeSourceKey?: string;
    principalEmail?: string;
    runtimePrincipalEmail?: string;
    resolvedEmail?: string;
    browserId?: string;
  };
  output?: {
    mediaUrl?: string;
    providerMediaId?: string;
    providerRequestId?: string;
    cropCoordinates?: {
      top?: number;
      left?: number;
      bottom?: number;
      right?: number;
    };
    runtimeSourceKey?: string;
    runtimePrincipalEmail?: string;
    browserId?: string;
    runtime?: {
      runtimeSourceKey?: string;
      principalEmail?: string;
      runtimePrincipalEmail?: string;
      resolvedEmail?: string;
      browserId?: string;
    };
  };
};

export class CreateVeo3NodeGenerationDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  ownerUserId!: string;

  @IsIn(['image', 'video', 'IMAGE', 'VIDEO'])
  mode!: 'image' | 'video' | 'IMAGE' | 'VIDEO';

  @IsString()
  @Matches(/\S/)
  prompt!: string;

  @IsOptional()
  @IsIn(['text-to-image', 'reference-to-image', 'TEXT_TO_IMAGE', 'REFERENCE_TO_IMAGE'])
  imageMode?: 'text-to-image' | 'reference-to-image' | 'TEXT_TO_IMAGE' | 'REFERENCE_TO_IMAGE';

  @IsOptional()
  @IsIn([
    'text-to-video',
    'image-to-video',
    'reference-to-video',
    'components-to-video',
    'TEXT_TO_VIDEO',
    'IMAGE_TO_VIDEO',
    'REFERENCE_TO_VIDEO',
    'COMPONENTS_TO_VIDEO',
  ])
  videoMode?:
    | 'text-to-video'
    | 'image-to-video'
    | 'reference-to-video'
    | 'components-to-video'
    | 'TEXT_TO_VIDEO'
    | 'IMAGE_TO_VIDEO'
    | 'REFERENCE_TO_VIDEO'
    | 'COMPONENTS_TO_VIDEO';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  aspectRatio?: string;

  @IsOptional()
  @IsIn([
    'quality',
    'fast',
    'lite',
    'fast-lower-priority',
    'lite-lower-priority',
    'QUALITY',
    'FAST',
    'LITE',
    'FAST_LOWER_PRIORITY',
    'LITE_LOWER_PRIORITY',
  ])
  modelTier?:
    | 'quality'
    | 'fast'
    | 'lite'
    | 'fast-lower-priority'
    | 'lite-lower-priority'
    | 'QUALITY'
    | 'FAST'
    | 'LITE'
    | 'FAST_LOWER_PRIORITY'
    | 'LITE_LOWER_PRIORITY';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  imageModel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  quality?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  durationSeconds?: number;

  @IsOptional()
  @IsInt()
  seed?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  referenceImages?: VeoReferenceImageInput[];

  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/|data:image\/)/i, { message: 'imageUrl must be an HTTP(S) URL or image data URL' })
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  runtimePrincipalEmail?: string;

  @IsOptional()
  @IsObject()
  parameters?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  wait?: boolean;

  @IsOptional()
  @IsInt()
  @IsPositive()
  timeoutMs?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  idempotencyKey?: string;
}
