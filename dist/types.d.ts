export interface RCConfig {
    clientId: string;
    clientSecret: string;
    jwt: string;
    serverUrl?: string;
}
export interface TokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope?: string;
}
export interface PaginationParams {
    page?: number;
    perPage?: number;
    dateFrom?: string;
    dateTo?: string;
}
export interface NavigationInfo {
    page: number;
    totalPages: number;
    perPage: number;
    totalElements: number;
}
export interface SMSMessage {
    id: string;
    uri?: string;
    type: string;
    direction: "Inbound" | "Outbound";
    from: {
        phoneNumber?: string;
        name?: string;
    };
    to: Array<{
        phoneNumber?: string;
        name?: string;
    }>;
    subject?: string;
    messageStatus: string;
    readStatus: string;
    priority: string;
    creationTime: string;
    lastModifiedTime: string;
    conversationId?: string;
}
export interface Conversation {
    id: string;
    uri?: string;
    messages?: SMSMessage[];
}
export interface CallLogRecord {
    id: string;
    uri?: string;
    sessionId: string;
    type: string;
    direction: "Inbound" | "Outbound";
    action: string;
    result: string;
    from: {
        phoneNumber?: string;
        name?: string;
        extensionId?: string;
    };
    to: {
        phoneNumber?: string;
        name?: string;
        extensionId?: string;
    };
    startTime: string;
    duration: number;
    recording?: {
        id: string;
        uri: string;
        contentUri: string;
    };
}
export interface ActiveCall {
    id: string;
    direction: "Inbound" | "Outbound";
    from: string;
    to: string;
    status: string;
    startTime?: string;
}
export interface Extension {
    id: string;
    uri?: string;
    extensionNumber: string;
    name: string;
    type: string;
    status: string;
    contact?: {
        firstName?: string;
        lastName?: string;
        email?: string;
        department?: string;
    };
}
export interface ExtensionPhoneNumber {
    id: string;
    uri?: string;
    phoneNumber: string;
    paymentType: string;
    type?: string;
    usageType?: string;
    status: string;
}
export interface ExtensionPresence {
    uri?: string;
    extension: {
        id: string;
        extensionNumber: string;
        name: string;
    };
    presenceStatus: string;
    telephonyStatus: string;
    userStatus: string;
    dndStatus: string;
    allowSeeMyPresence?: boolean;
}
export interface Meeting {
    id: string;
    uuid?: string;
    topic: string;
    type?: number;
    status?: string;
    startTime?: string;
    duration?: number;
    timezone?: string;
    password?: string;
    h323Password?: string;
    hostId?: string;
    joinUrl?: string;
    startUrl?: string;
    createdAt?: string;
}
export interface MeetingInvitation {
    invitation: string;
}
export interface Message {
    id: string;
    uri?: string;
    type: "Fax" | "SMS" | "VoiceMail" | "Pager";
    direction: "Inbound" | "Outbound";
    from: {
        phoneNumber?: string;
        name?: string;
    };
    to: Array<{
        phoneNumber?: string;
        name?: string;
    }>;
    subject?: string;
    messageStatus: string;
    readStatus: string;
    creationTime: string;
    lastModifiedTime: string;
    attachments?: MessageAttachment[];
}
export interface MessageAttachment {
    id: string;
    uri?: string;
    type: string;
    contentType: string;
    size?: number;
}
export interface Voicemail {
    id: string;
    uri?: string;
    from: {
        phoneNumber?: string;
        name?: string;
    };
    to: Array<{
        phoneNumber?: string;
        name?: string;
    }>;
    subject?: string;
    messageStatus: string;
    readStatus: string;
    priority: string;
    creationTime: string;
    lastModifiedTime: string;
    duration?: number;
    attachments?: MessageAttachment[];
}
export interface Contact {
    id: string;
    uri?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    company?: string;
    jobTitle?: string;
    phoneNumbers?: Array<{
        phoneNumber: string;
        phoneNumberType: string;
    }>;
    addresses?: Array<{
        street?: string;
        city?: string;
        state?: string;
        zip?: string;
        country?: string;
        addressType?: string;
    }>;
}
export interface CallQueue {
    id: string;
    uri?: string;
    extensionNumber: string;
    name: string;
    type: string;
    status: string;
}
export interface CallQueueMember {
    id: string;
    extensionNumber: string;
    name: string;
    uri?: string;
}
export interface CallLogAnalytics {
    records: CallLogRecord[];
    navigation: NavigationInfo;
}
export interface UsageReport {
    records: Array<{
        resource: string;
        usage: number;
        unit: string;
        period?: string;
    }>;
}
export interface AccountInfo {
    id: string;
    uri?: string;
    name: string;
    mainNumber?: string;
    status: string;
    setupWizardState?: string;
    signupInfo?: {
        email: string;
        firstLoginTime?: string;
        registrationTime?: string;
    };
    serviceInfo?: {
        uri?: string;
        brand?: {
            id: string;
            name: string;
        };
        servicePlan?: {
            id: string;
            name: string;
        };
        billingPlan?: {
            id: string;
            name: string;
        };
    };
}
export interface PhoneNumber {
    id?: string;
    phoneNumber: string;
    paymentType: string;
    type?: string;
    usageType?: string;
    status?: string;
    extension?: {
        id: string;
        extensionNumber: string;
        name: string;
    };
}
export interface ServiceInfo {
    uri?: string;
    brand?: {
        id: string;
        name: string;
    };
    servicePlan?: {
        id: string;
        name: string;
    };
    billingPlan?: {
        id: string;
        name: string;
    };
    uBrand?: {
        id: string;
        name: string;
    };
    contractedCountry?: {
        id: string;
        name: string;
    };
}
export interface BlockedNumber {
    id?: string;
    phoneNumber: string;
    label?: string;
    status: "Blocked" | "Allowed";
}
//# sourceMappingURL=types.d.ts.map