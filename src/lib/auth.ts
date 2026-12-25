import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret-par-defaut-changez-le';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Hasher un mot de passe
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

// Vérifier un mot de passe
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// Générer un token JWT
//export function generateToken(userId: string, email: string, role: string): string {
//  return jwt.sign(
  //  { userId, email, role },
   // JWT_SECRET,
  //  { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
 // );
//}

// Vérifier un token JWT
//export function verifyToken(token: string): any {
  //try {
 //   return jwt.verify(token, JWT_SECRET);
 // } catch (error) {
 //   return null;
//  }
//}