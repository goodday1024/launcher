const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 创建临时目录
const tempDir = '/tmp/brigadier_temp';
if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true });
}
fs.mkdirSync(tempDir, { recursive: true });

// 创建包目录结构
const packageDir = path.join(tempDir, 'com', 'mojang', 'brigadier', 'exceptions');
const brigadierDir = path.join(tempDir, 'com', 'mojang', 'brigadier');
fs.mkdirSync(packageDir, { recursive: true });
fs.mkdirSync(brigadierDir, { recursive: true });

// 创建 BuiltInExceptionProvider.java (作为接口)
const builtInExceptionProviderJava = `package com.mojang.brigadier.exceptions;

public interface BuiltInExceptionProvider {
    SimpleCommandExceptionType doubleTooLow();
    SimpleCommandExceptionType doubleTooHigh();
    SimpleCommandExceptionType floatTooLow();
    SimpleCommandExceptionType floatTooHigh();
    SimpleCommandExceptionType integerTooLow();
    SimpleCommandExceptionType integerTooHigh();
    SimpleCommandExceptionType longTooLow();
    SimpleCommandExceptionType longTooHigh();
    SimpleCommandExceptionType literalIncorrect();
    SimpleCommandExceptionType readerExpectedStartOfQuote();
    SimpleCommandExceptionType readerExpectedEndOfQuote();
    SimpleCommandExceptionType readerInvalidEscape();
    SimpleCommandExceptionType readerInvalidBool();
    SimpleCommandExceptionType readerInvalidInt();
    SimpleCommandExceptionType readerExpectedInt();
    SimpleCommandExceptionType readerInvalidLong();
    SimpleCommandExceptionType readerExpectedLong();
    SimpleCommandExceptionType readerInvalidDouble();
    SimpleCommandExceptionType readerExpectedDouble();
    SimpleCommandExceptionType readerInvalidFloat();
    SimpleCommandExceptionType readerExpectedFloat();
    SimpleCommandExceptionType readerExpectedBool();
    SimpleCommandExceptionType readerExpectedSymbol();
    SimpleCommandExceptionType dispatcherUnknownCommand();
    SimpleCommandExceptionType dispatcherUnknownArgument();
    SimpleCommandExceptionType dispatcherExpectedArgumentSeparator();
    SimpleCommandExceptionType dispatcherParseException();
}`;

// 创建 SimpleCommandExceptionType.java
const simpleCommandExceptionTypeJava = `package com.mojang.brigadier.exceptions;

public class SimpleCommandExceptionType {
    private final String message;
    
    public SimpleCommandExceptionType(String message) {
        this.message = message;
    }
    
    public String getMessage() {
        return message;
    }
}`;

// 创建 CommandSyntaxException.java
const commandSyntaxExceptionJava = `package com.mojang.brigadier.exceptions;

import com.mojang.brigadier.Message;

public class CommandSyntaxException extends Exception {
    public static boolean ENABLE_COMMAND_STACK_TRACES = true;
    
    private final Message message;
    private final String input;
    private final int cursor;
    
    public CommandSyntaxException(Message message, String input) {
        this.message = message;
        this.input = input;
        this.cursor = -1;
    }
    
    public CommandSyntaxException(Message message, String input, int cursor) {
        this.message = message;
        this.input = input;
        this.cursor = cursor;
    }
    
    public Message getRawMessage() {
        return message;
    }
    
    public String getInput() {
        return input;
    }
    
    public int getCursor() {
        return cursor;
    }
}`;

// 创建 CommandExceptionType.java
const commandExceptionTypeJava = `package com.mojang.brigadier.exceptions;

public interface CommandExceptionType {
}`;

// 创建 Dynamic2CommandExceptionType.java
const dynamic2CommandExceptionTypeJava = `package com.mojang.brigadier.exceptions;

import com.mojang.brigadier.Message;

public class Dynamic2CommandExceptionType implements CommandExceptionType {
    private final Function function;
    
    public Dynamic2CommandExceptionType(Function function) {
        this.function = function;
    }
    
    public CommandSyntaxException create(final Object a, final Object b) {
        return new CommandSyntaxException(function.apply(a, b), "");
    }
    
    public CommandSyntaxException createWithContext(final Object a, final Object b, final String input, final int cursor) {
        return new CommandSyntaxException(function.apply(a, b), input, cursor);
    }
    
    public interface Function {
        Message apply(Object a, Object b);
    }
}`;

// 创建 DynamicCommandExceptionType.java
const dynamicCommandExceptionTypeJava = `package com.mojang.brigadier.exceptions;

import com.mojang.brigadier.Message;
import java.util.function.Function;

public class DynamicCommandExceptionType implements CommandExceptionType {
    private final Function<Object, Message> function;
    
    public DynamicCommandExceptionType(Function<Object, Message> function) {
        this.function = function;
    }
    
    public CommandSyntaxException create(final Object arg) {
        return new CommandSyntaxException(function.apply(arg), "");
    }
    
    public CommandSyntaxException createWithContext(final Object arg, final String input, final int cursor) {
        return new CommandSyntaxException(function.apply(arg), input, cursor);
    }
}`;

// 创建 Message.java
const messageJava = `package com.mojang.brigadier;

public interface Message {
    String getString();
}`;

// 写入文件
fs.writeFileSync(path.join(packageDir, 'BuiltInExceptionProvider.java'), builtInExceptionProviderJava);
fs.writeFileSync(path.join(packageDir, 'SimpleCommandExceptionType.java'), simpleCommandExceptionTypeJava);
fs.writeFileSync(path.join(packageDir, 'CommandSyntaxException.java'), commandSyntaxExceptionJava);
fs.writeFileSync(path.join(packageDir, 'CommandExceptionType.java'), commandExceptionTypeJava);
fs.writeFileSync(path.join(packageDir, 'Dynamic2CommandExceptionType.java'), dynamic2CommandExceptionTypeJava);
fs.writeFileSync(path.join(packageDir, 'DynamicCommandExceptionType.java'), dynamicCommandExceptionTypeJava);
fs.writeFileSync(path.join(brigadierDir, 'Message.java'), messageJava);

try {
    // 编译 Java 文件
    console.log('编译Java文件...');
    execSync(`javac -d ${tempDir} ${tempDir}/com/mojang/brigadier/*.java ${tempDir}/com/mojang/brigadier/exceptions/*.java`, { stdio: 'inherit' });
    
    // 创建 JAR 文件
    const jarPath = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft/libraries/com/mojang/brigadier/1.3.10/brigadier-1.3.10.jar';
    execSync(`cd ${tempDir} && jar cf ${jarPath} com/`, { stdio: 'inherit' });
    
    console.log('成功创建 brigadier-1.3.10.jar (接口版本)');
} catch (error) {
    console.error('创建 JAR 文件时出错:', error.message);
} finally {
    // 清理临时文件
    if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true });
    }
}