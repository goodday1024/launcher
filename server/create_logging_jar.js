const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');

// 创建临时目录
const tempDir = '/tmp/mojang-logging';
fs.ensureDirSync(tempDir);
fs.ensureDirSync(path.join(tempDir, 'com/mojang/logging'));

// 创建LogUtils.java源文件
const logUtilsSource = `package com.mojang.logging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class LogUtils {
    public static Logger getLogger() {
        return LoggerFactory.getLogger("Minecraft");
    }
    
    public static Logger getLogger(String name) {
        return LoggerFactory.getLogger(name);
    }
    
    public static Logger getLogger(Class<?> clazz) {
        return LoggerFactory.getLogger(clazz);
    }
}`;

fs.writeFileSync(path.join(tempDir, 'com/mojang/logging/LogUtils.java'), logUtilsSource);

try {
    // 编译Java文件
    console.log('编译LogUtils.java...');
    execSync(`javac -cp "/Users/zhangzihang/Desktop/启动器/server/data/minecraft/libraries/org/slf4j/slf4j-api/2.0.16/slf4j-api-2.0.16.jar" "${path.join(tempDir, 'com/mojang/logging/LogUtils.java')}"`, {
        cwd: tempDir
    });
    
    // 创建JAR文件
    console.log('创建JAR文件...');
    const jarPath = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft/libraries/com/mojang/logging/1.5.10/logging-1.5.10.jar';
    execSync(`jar cf "${jarPath}" com/mojang/logging/LogUtils.class`, {
        cwd: tempDir
    });
    
    console.log('✓ 成功创建 logging-1.5.10.jar');
    
    // 清理临时文件
    fs.removeSync(tempDir);
    
} catch (error) {
    console.error('创建JAR文件失败:', error.message);
    fs.removeSync(tempDir);
    process.exit(1);
}