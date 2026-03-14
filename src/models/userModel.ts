import { compare, hash } from "bcryptjs";
import mongoose, {
    CallbackWithoutResultAndOptionalError,
    Document,
    HydratedDocument,
    Model,
    Schema,
    SchemaTypes,
    Types
} from "mongoose";

export interface IUserAddress {
    line1: string;
    city: string;
    state: string;
    zip: string;
    label?: string;
    isDefault?: boolean;
}

export type UserRole = "Superadmin" | "admin" | "subscriber" | "user";

export interface IUser extends Document<Types.ObjectId> {
    name: string;
    email: string;
    mobile: string;
    password: string;
    role: UserRole;
    role_id?: string;
    dateOfBirth?: Date;
    gender?: string;
    username?: string;
    profilePic?: string;
    otp?: string;
    otpExpiry?: number;
    token?: string;
    user_id?: string;
    user_guid?: string;
    location_id?: unknown;
    is_active?: boolean;
    is_deleted?: boolean;
    created_by?: string;
    created_on_date?: Date;
    status?: string;
    login_policy?: string;
    last_modified_on_date?: Date;
    createdAt?: Date;
    updatedAt?: Date;
    __v?: number;
    deletedAt?: Date;
    addresses?: IUserAddress[];
}

export interface PublicUser {
    id: string;
    name: string;
    number: string;
    email: string;
    role: UserRole;
    isActive: boolean;
}

export interface SignUpInput {
    name: string;
    number: string;
    email: string;
    password: string;
    role: UserRole;
}

export interface SignInInput {
    identifier: string;
    password: string;
}

export interface ForgotPasswordOtpInput {
    email: string;
    otp: string;
    otpExpiry: number;
}

export interface SetUserActiveStatusInput {
    userId: string;
    isActive?: boolean;
}

export interface PaginationOptions {
    page: number;
    limit: number;
}

export interface PaginatedUsers {
    users: PublicUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

const SALT_ROUNDS = 10;
const allowedRoles: UserRole[] = ["Superadmin", "admin", "subscriber", "user"];
const phoneNumberPattern = /^\d{10}$/;

type UserDocument = HydratedDocument<IUser>;

const UserSchema: Schema<IUser> = new Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        mobile: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            match: [phoneNumberPattern, "Number must be exactly 10 digits."]
        },
        role: { type: String, enum: allowedRoles, required: true },
        role_id: { type: String, default: "" },
        dateOfBirth: { type: Date },
        gender: { type: String },
        username: { type: String, default: "" },
        profilePic: { type: String },
        otp: { type: String },
        otpExpiry: { type: Number },
        token: { type: String },
        user_id: { type: String, default: "" },
        user_guid: { type: String, default: "" },
        location_id: { type: SchemaTypes.Mixed, default: "" },
        is_active: { type: Boolean, default: true },
        is_deleted: { type: Boolean, default: false },
        created_by: { type: String, default: "" },
        created_on_date: { type: Date, default: Date.now },
        status: { type: String, default: "active" },
        login_policy: { type: String, default: "single" },
        last_modified_on_date: { type: Date, default: Date.now },
        deletedAt: { type: Date },
        addresses: [
            {
                line1: { type: String, required: true },
                city: { type: String, required: true },
                state: { type: String, required: true },
                zip: { type: String, required: true },
                label: { type: String, default: "Home" },
                isDefault: { type: Boolean, default: false }
            }
        ]
    },
    { timestamps: true, versionKey: "__v" }
);

UserSchema.pre("save", function updateDerivedFields(
    this: UserDocument,
    next: CallbackWithoutResultAndOptionalError
) {
    if (!this.username) {
        this.username = this.email.split("@")[0];
    }

    if (!this.user_id) {
        this.user_id = this._id.toString();
    }

    if (!this.user_guid) {
        this.user_guid = this._id.toString();
    }

    this.last_modified_on_date = new Date();
    next();
});

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

const toPublicUser = (user: UserDocument): PublicUser => ({
    id: user._id.toString(),
    name: user.name,
    number: user.mobile,
    email: user.email,
    role: user.role,
    isActive: user.is_active !== false
});

export const userModel = {
    async getAll({ page, limit }: PaginationOptions): Promise<PaginatedUsers> {
        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
            User.find({ is_deleted: false }).sort({ createdAt: -1 }).skip(skip).limit(limit),
            User.countDocuments({ is_deleted: false })
        ]);

        return {
            users: users.map(toPublicUser),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1
        };
    },

    async signUp({ name, number, email, password, role }: SignUpInput): Promise<PublicUser> {
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedNumber = number.trim();

        if (!phoneNumberPattern.test(normalizedNumber)) {
            throw new Error("Number must be exactly 10 digits and numeric.");
        }

        if (!allowedRoles.includes(role)) {
            throw new Error("Role must be one of: Superadmin, admin, subscriber, user.");
        }

        const existingUser = await User.findOne({
            $or: [{ email: normalizedEmail }, { mobile: normalizedNumber }]
        });

        if (existingUser?.email === normalizedEmail) {
            throw new Error("Email is already registered.");
        }

        if (existingUser?.mobile === normalizedNumber) {
            throw new Error("Number is already registered.");
        }

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            mobile: normalizedNumber,
            password: await hash(password, SALT_ROUNDS),
            role
        });

        return toPublicUser(newUser);
    },

    async signIn({ identifier, password }: SignInInput): Promise<PublicUser | null> {
        const normalizedIdentifier = identifier.trim();
        const userQuery = phoneNumberPattern.test(normalizedIdentifier)
            ? { mobile: normalizedIdentifier, is_deleted: false }
            : { email: normalizedIdentifier.toLowerCase(), is_deleted: false };

        const user = await User.findOne(userQuery);

        if (!user) {
            return null;
        }

        if (user.is_active === false) {
            throw new Error("User account is inactive.");
        }

        const passwordMatches = await compare(password, user.password);
        if (!passwordMatches) {
            return null;
        }

        return toPublicUser(user);
    },

    async setForgotPasswordOtp({ email, otp, otpExpiry }: ForgotPasswordOtpInput): Promise<boolean> {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOneAndUpdate(
            { email: normalizedEmail, is_deleted: false },
            {
                otp,
                otpExpiry,
                last_modified_on_date: new Date()
            },
            { new: true }
        );

        return Boolean(user);
    },

    async setUserActiveStatus({ userId, isActive }: SetUserActiveStatusInput): Promise<PublicUser | null> {
        const user = await User.findOne({ _id: userId, is_deleted: false });

        if (!user) {
            return null;
        }

        user.is_active = isActive ?? !(user.is_active !== false);
        user.status = user.is_active ? "active" : "inactive";
        user.last_modified_on_date = new Date();

        await user.save();

        return toPublicUser(user);
    }
};

export default User;